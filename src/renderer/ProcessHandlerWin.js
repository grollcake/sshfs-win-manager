import { exec, execFile, spawn } from 'child_process'

import { dirname } from 'path'
import { existsSync as fileExistsSync } from 'fs'

class ProcessHandlerWin {
  constructor (settings) {
    this.settings = settings

    // Mount points of running or starting processes. A starting process doesn't
    // show up as a logical drive yet, so 'auto' must skip these as well
    this.reservedMountPoints = []
  }

  create (conn) {
    return new Promise(async (resolve, reject) => {
      if (this.settings.sshfsBinary.endsWith('sshfs-win.exe')) {
        this.settings.sshfsBinary = this.settings.sshfsBinary.replace(/sshfs-win\.exe$/, 'sshfs.exe')
      }

      if (!fileExistsSync(this.settings.sshfsBinary)) {
        reject(new Error(`SSHFS binary not found at "${this.settings.sshfsBinary}". Check your settings`)); return
      }

      let mountPoint = conn.mountPoint

      if (mountPoint === 'auto') {
        try {
          mountPoint = await this.getFirstAvailableDriveLetter(conn.preferredMountPoint)
        } catch (error) {
          reject(error); return
        }

        conn.preferredMountPoint = mountPoint
      }

      // Must run right after the lookup, with no await in between
      this.reservedMountPoints.push(mountPoint)

      let cmdArgs = [
        `${conn.user}@${conn.host}:${conn.folder}`,
        mountPoint,
        `-p${conn.port}`,
        `-ovolname=${conn.name.substr(0, 32)}`,
        '-odebug',
        '-ologlevel=debug1',
        '-oStrictHostKeyChecking=no',
        '-oUserKnownHostsFile=/dev/null'
      ]

      if (conn.advanced.customCmdlOptionsEnabled) {
        let optionalArgs = []

        conn.advanced.customCmdlOptions.forEach(arg => {
          cmdArgs = cmdArgs.filter(a => a.substr(2, arg.name.length) !== arg.name)

          if (arg.value !== '') {
            optionalArgs.push(`-o${arg.name}=${arg.value}`)
          } else {
            optionalArgs.push(`-o${arg.name}`)
          }
        })

        cmdArgs = [
          ...cmdArgs,
          ...optionalArgs
        ]
      } else {
        cmdArgs = [
          ...cmdArgs,
          ...[
            '-oidmap=user',
            '-ouid=-1',
            '-ogid=-1',
            '-oumask=000',
            '-ocreate_umask=000',
            '-omax_readahead=1GB',
            '-oallow_other',
            '-olarge_read',
            '-okernel_cache',
            '-ofollow_symlinks'
          ]
        ]
      }

      const hasCustomReconnect = conn.advanced.customCmdlOptionsEnabled &&
        conn.advanced.customCmdlOptions.some(arg => arg.name === 'reconnect')

      if (conn.advanced.reconnect && !hasCustomReconnect) {
        cmdArgs.push('-oreconnect')
      }

      if (conn.authType === 'password' || conn.authType === 'password-ask') {
        cmdArgs.push('-oPreferredAuthentications=password')
        cmdArgs.push('-opassword_stdin')
      }

      if (conn.authType === 'key-file') {
        cmdArgs.push('-oPreferredAuthentications=publickey')
        cmdArgs.push(`-oIdentityFile="${conn.keyFile.replace(/\\/g, '/')}"`)
      }

      console.log('-'.repeat(80))
      console.log('date:', new Date().toISOString())
      console.log('conn:', `{${conn.uuid}}`, `(${conn.name})`)
      console.log('conntype:', conn.authType)
      console.log('cmd:', `"${this.settings.sshfsBinary}" ${cmdArgs.join(' ')}`)

      const process = spawn(this.settings.sshfsBinary, cmdArgs, {
        env: {
          PATH: dirname(this.settings.sshfsBinary)
        }
      })

      if (conn.authType === 'password' || conn.authType === 'password-ask') {
        process.stdin.write(conn.password + '\n')
      }

      process.stdout.on('data', data => {
        console.log(`{${conn.uuid}} stdout:`, data.toString())
      })

      let debugOutput = ''
      let lastDebugMessage = ''

      process.stderr.on('data', data => {
        data = data.toString().trim()

        console.log(`{${conn.uuid}} stderr:`, data)

        debugOutput += data
        debugOutput = debugOutput.substr(-512)
        lastDebugMessage = data

        if (data.includes('service sshfs has been started')) {
          resolve(process)
        }
      })

      process.on('error', error => {
        this.releaseMountPoint(mountPoint)

        reject(error)
      })

      process.on('close', exitCode => {
        this.releaseMountPoint(mountPoint)

        console.log(`{${conn.uuid}}`, 'exit:', exitCode)

        if (debugOutput.includes('no such identity')) {
          reject(new Error('Private key not found: ' + conn.keyFile))
        }

        if (debugOutput.includes('mount point in use')) {
          reject(new Error('Mount point in use'))
        }

        if (debugOutput.includes('Permission denied')) {
          if (conn.authType === 'key-file') {
            reject(new Error('Invalid user name'))
          } else {
            reject(new Error('Invalid user name or password'))
          }
        }

        if (debugOutput.includes('Permission denied')) {
          reject(new Error('Invalid user name or password'))
        }

        reject(new Error(lastDebugMessage))
      })
    })
  }

  releaseMountPoint (mountPoint) {
    const index = this.reservedMountPoints.indexOf(mountPoint)

    if (index !== -1) {
      this.reservedMountPoints.splice(index, 1)
    }
  }

  terminate (pid) {
    return new Promise(resolve => {
      exec(`taskkill /PID ${pid} /T /F`, () => {
        resolve()
      })
    })
  }

  exists (pid) {
    return new Promise(resolve => {
      exec(`tasklist /FI "PID eq ${pid}"`, (err, stdout) => {
        if (!err) {
          if (stdout.toString().includes(pid)) {
            resolve(true)
          } else {
            resolve(false)
          }
        } else {
          resolve(false)
        }
      })
    })
  }

  // WMIC is no longer shipped with recent Windows 11 releases, so use PowerShell instead
  runPowerShell (command) {
    return new Promise((resolve, reject) => {
      const args = ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference = 'Stop'; ${command}`]

      execFile('powershell.exe', args, { windowsHide: true }, (err, stdout) => {
        if (err) {
          reject(err)
        } else {
          resolve(stdout.toString().trim())
        }
      })
    })
  }

  async getChildProcessPid (parentPid) {
    const pid = parseInt(await this.runPowerShell(
      `Get-CimInstance Win32_Process -Filter "Name='sshfs.exe' AND ParentProcessId=${parentPid}" | Select-Object -First 1 -ExpandProperty ProcessId`
    ))

    if (isNaN(pid)) {
      throw new Error('Process not found')
    }

    return pid
  }

  async getLastSpawnedProcess () {
    const output = await this.runPowerShell(
      `Get-CimInstance Win32_Process -Filter "Name='sshfs.exe'" | Sort-Object CreationDate | Select-Object -Last 1 | ForEach-Object { '{0}|{1:o}' -f $_.ProcessId, $_.CreationDate }`
    )

    if (!output) {
      throw new Error('Process not found')
    }

    const [pid, creationDate] = output.split('|')

    return { pid: parseInt(pid), creationDate: new Date(creationDate) }
  }

  async getFirstAvailableDriveLetter (preferredMountPoint = null) {
    const output = await this.runPowerShell('[Environment]::GetLogicalDrives()')

    const usedDriveLetters = [...output.split('\n'), ...this.reservedMountPoints].map(i => i.trim().substr(0, 1).toUpperCase())
    const availableDriveLetters = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(i => !usedDriveLetters.includes(i))

    if (availableDriveLetters.length === 0) {
      throw new Error('No drive letter available')
    }

    if (preferredMountPoint && availableDriveLetters.includes(preferredMountPoint.substr(0, 1))) {
      return preferredMountPoint
    }

    return availableDriveLetters[0] + ':'
  }
}

export default ProcessHandlerWin
