<template>
  <Window title="SSHFS-Win Manager" closeAction="hide" @close="showRunningInBackgroundNotification">
    <div class="wrap">
      <div class="left">
        <div class="connection-list" :class="{'has-debug-panel': appSettings.showDebugPanel}">
          <div v-if="!hasConnections" class="no-data">
            <h1>No connections yet</h1>
            <p>Click 'Add Connection' to set up your first one</p>
          </div>

          <draggable :list="connections" @end="updateConnectionList" chosenClass="highlight-item" dragClass="hide-dragging-item" handle=".grip" animation="200">
            <ConnectionItem v-for="conn in connections" :key="conn.uuid" :conn="conn" @connect="connect" @disconnect="disconnect" @edit="editConnection"/>
          </draggable>
        </div>

        <transition name="toast">
          <div v-if="deletedConnection" class="toast" :class="{'above-debug-panel': appSettings.showDebugPanel}" role="status">
            <span class="message">Deleted '{{deletedConnection.conn.name}}'</span>
            <button type="button" @click="undoDelete">Undo</button>
          </div>
        </transition>

        <div v-show="appSettings.showDebugPanel" class="debug-panel">
          <div class="title">DEBUG OUTPUT</div>
          <div class="debug-actions">
            <button v-tooltip="'Clear debug output'" @click="clearDebugOutput">
              <Icon icon="unavailable"/>
            </button>
            <button v-tooltip="'Copy debug output to clipboard'" @click="copyDebugOutput">
              <Icon icon="duplicate"/>
            </button>
          </div>
          <textarea v-model="debugOutput" readonly ref="debugOutput"></textarea>
        </div>
      </div>

      <div class="right">
        <button class="btn" @click="addNewConnection">
          <Icon icon="plus"/>
          Add Connection
        </button>

        <div class="bottom-actions">
          <button v-if="isDev" class="btn" @click="clearVuex">
            <Icon icon="unavailable"/>
            Clear Vuex State
          </button>
          <button class="btn" @click="settings">
            <Icon icon="settings"/>
            Settings
          </button>
          <button class="btn" @click="about">
            <Icon icon="help"/>
            About
          </button>
        </div>
      </div>
    </div>
  </Window>
</template>

<script>
import fs from 'fs'
import { remote, clipboard } from 'electron'

import draggable from 'vuedraggable'

import ProcessManager from '@/ProcessManager'

import Window from '@/components/Window'
import Icon from '@/components/Icon'
import ConnectionItem from './ConnectionItem'

const windowManager = remote.require('electron-window-manager')

export default {
  name: 'main-window',

  components: {
    draggable,

    Window,
    Icon,

    ConnectionItem
  },

  methods: {
    connect (conn) {
      conn.status = 'connecting'

      const connect = c => {
        ProcessManager.create(c).then(pid => {
          const current = this.getCurrentConnection(conn)

          current.pid = pid
          current.status = 'connected'
          current.preferredMountPoint = c.preferredMountPoint

          this.updateConnectionList()
        }).catch(error => {
          this.getCurrentConnection(conn).status = 'disconnected'

          this.updateConnectionList()

          this.notify(`Can't connect to '${conn.name}': ${error}`, 'error-icon')
        })
      }

      if (conn.authType === 'password-ask') {
        const window = windowManager.createNew('password-prompt-window', '', `/index.html#password-prompt/${conn.uuid}`, null, {
          height: 190,
          width: 350,
          useContentSize: true,
          frame: false,
          maximizable: false,
          minimizable: false,
          resizable: false,
          modal: true,
          parent: windowManager.get('main-window').object
        }).create()

        window.object.once('ready-to-show', () => {
          window.object.show()
        })

        windowManager.bridge.once('main-window-message', data => {
          switch (data.message) {
            case 'connection-password':
              connect(data.conn)
              break

            case 'connection-password-cancel':
              conn.status = 'disconnected'
              break
          }
        })
      } else {
        connect(conn)
      }
    },

    disconnect (conn) {
      conn.status = 'disconnecting'

      ProcessManager.terminate(conn.pid).then(() => {
        conn.status = 'disconnected'

        this.updateConnectionList()
      })
    },

    addNewConnection () {
      const window = windowManager.createNew('add-new-connection-window', '', '/index.html#add-new-connection', null, {
        height: 700,
        width: 540,
        useContentSize: true,
        frame: false,
        maximizable: false,
        minimizable: false,
        resizable: false,
        modal: true,
        parent: windowManager.get('main-window').object
      }).create()

      window.object.once('ready-to-show', () => {
        window.object.show()
      })
    },

    editConnection (conn) {
      const window = windowManager.createNew('edit-connection-window', '', `/index.html#edit-connection/${conn.uuid}`, null, {
        height: 700,
        width: 540,
        useContentSize: true,
        frame: false,
        maximizable: false,
        minimizable: false,
        resizable: false,
        modal: true,
        parent: windowManager.get('main-window').object
      }).create()

      window.object.once('ready-to-show', () => {
        window.object.show()
      })
    },

    deleteConnection (conn) {
      const index = this.connections.findIndex(a => a.uuid === conn.uuid)

      this.$store.dispatch('DELETE_CONNECTION', conn)

      this.deletedConnection = { conn, index }

      clearTimeout(this.undoTimer)
      this.undoTimer = setTimeout(() => {
        this.deletedConnection = null
      }, 8000)
    },

    undoDelete () {
      const { conn, index } = this.deletedConnection
      const connections = [...this.connections]

      connections.splice(index, 0, conn)

      this.$store.dispatch('REFRESH_CONNECTIONS', connections)

      clearTimeout(this.undoTimer)
      this.deletedConnection = null
    },

    settings () {
      const window = windowManager.createNew('settings-window', '', '/index.html#settings', null, {
        height: 365,
        width: 500,
        useContentSize: true,
        frame: false,
        maximizable: false,
        minimizable: false,
        resizable: false,
        modal: true,
        parent: windowManager.get('main-window').object
      }).create()

      window.object.once('ready-to-show', () => {
        window.object.show()
      })
    },

    about () {
      const window = windowManager.createNew('about-window', '', '/index.html#about', null, {
        height: 380,
        width: 550,
        useContentSize: true,
        frame: false,
        maximizable: false,
        minimizable: false,
        resizable: false,
        modal: true,
        parent: windowManager.get('main-window').object
      }).create()

      window.object.once('ready-to-show', () => {
        window.object.show()
      })
    },

    showRunningInBackgroundNotification () {
      if (!this.runningInBackgroundNotificationShowed) {
        if (this.$store.state.Settings.settings.displayTrayMessageOnClose) {
          this.notify('Program still running in the system tray')

          this.runningInBackgroundNotificationShowed = true
        }
      }
    },

    clearVuex () {
      this.$store.dispatch('CLEAR_CONNECTIONS')
      this.$store.dispatch('RESET_SETTINGS')
    },

    notify (text, icon = 'app-icon') {
      /* eslint-disable-next-line */
      new Notification('SSHFS-Win Manager', {
        icon: __static + '/' + icon + '.png',
        body: text
      })
    },

    // The store replaces the connection objects on every refresh, so a reference
    // kept during an async operation may no longer be the displayed one
    getCurrentConnection (conn) {
      return this.connections.find(a => a.uuid === conn.uuid) || conn
    },

    getConnectionByPid (pid) {
      return this.connections.find(a => a.pid === pid)
    },

    clearDebugOutput () {
      this.debugOutput = ''
    },

    copyDebugOutput () {
      clipboard.writeText(this.debugOutput)

      this.notify('Debug output copied to clipboard')
    },

    updateConnectionList () {
      this.$store.dispatch('REFRESH_CONNECTIONS', this.connections)
    }
  },

  computed: {
    hasConnections () {
      return this.connections.length > 0
    },

    isDev () {
      return process.env.NODE_ENV === 'development'
    },

    connections () {
      return this.$store.state.Data.connections
    },

    appSettings () {
      return this.$store.state.Settings.settings
    }
  },

  data () {
    return {
      deletedConnection: null,
      runningInBackgroundNotificationShowed: false,
      debugOutput: ''
    }
  },

  mounted () {
    const originalConsoleLog = console.log.bind(console)

    console.log = (...args) => {
      if (this.appSettings.showDebugPanel) {
        const data = args.join(' ').trim()

        if (!data.match(/\[?\d{5}\]?/gm)) {
          this.debugOutput += '\n' + data

          this.$nextTick().then(() => {
            this.$refs.debugOutput.scrollTop = this.$refs.debugOutput.scrollHeight
          })
        }
      }

      originalConsoleLog(...args)
    }

    this.connections.forEach(conn => {
      conn.status = 'disconnected'
      conn.pid = null

      if (conn.advanced.connectOnStartup) {
        this.connect(conn)
      }
    })

    // Sent by the edit window
    windowManager.bridge.on('delete-connection', uuid => {
      const conn = this.connections.find(a => a.uuid === uuid)

      if (conn) {
        this.deleteConnection(conn)
      }
    })

    ProcessManager.on('terminated', pid => {
      let conn = this.getConnectionByPid(pid)

      if (conn) {
        conn.pid = null
        conn.status = 'disconnected'
      }
    })

    ProcessManager.on('not-found', pid => {
      let conn = this.getConnectionByPid(pid)

      if (conn) {
        conn.pid = null
        conn.status = 'disconnected'

        this.notify(`'${conn.name}' was disconnected due to a connection error.\nCheck your internet connection`, 'error-icon')
      }
    })

    ProcessManager.on('timeout', conn => {
      const mountPoint = conn.mountPoint === 'auto' ? conn.preferredMountPoint : conn.mountPoint

      if (mountPoint && fs.existsSync(mountPoint)) {
        ProcessManager.getLastSpawnedProcess().then(process => {
          let foundConnection = this.connections.find(i => i.pid === process.pid)

          if (!foundConnection) {
            const current = this.getCurrentConnection(conn)

            current.pid = process.pid
            current.status = 'connected'
            current.preferredMountPoint = conn.preferredMountPoint

            ProcessManager.watch(process.pid)

            this.notify(`'${conn.name}' tracked using alternative method`)
          } else {
            throw new Error('Process not found')
          }
        }).catch(error => {
          const current = this.getCurrentConnection(conn)

          current.pid = null
          current.status = 'disconnected'

          this.notify(`Can't connect to '${conn.name}': ${error}`, 'error-icon')
        })
      } else {
        const current = this.getCurrentConnection(conn)

        current.pid = null
        current.status = 'disconnected'

        this.notify(`Process Timeout: Couldn't connect to '${conn.name}'`, 'error-icon')
      }
    })
  }
}
</script>

<style lang="less" scoped>
.wrap {
  padding: 0;
  display: flex;

  .left {
    @debug-panel-height: 200px;

    flex: 1;
    height: calc(100vh - 32px);
    position: relative;

    .connection-list {
      height: 100%;
      overflow: auto;

      &.has-debug-panel {
        height: calc(100% - @debug-panel-height);
      }

      .no-data {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        text-align: center;
        color: fade(contrast(@main-color), 20%);
      }
    }

    .toast {
      position: absolute;
      bottom: 16px;
      left: 50%;
      z-index: 1;
      display: flex;
      align-items: center;
      max-width: calc(100% - 32px);
      padding: 6px 6px 6px 16px;
      border-radius: 10px;
      background: lighten(@main-color, 14%);
      box-shadow: 0 6px 20px fade(#000, 35%);
      color: contrast(@main-color);
      font-size: 13px;
      transform: translateX(-50%);

      &.above-debug-panel {
        bottom: @debug-panel-height + 16px;
      }

      .message {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      button {
        margin-left: 14px;
        padding: 7px 12px;
        border: none;
        border-radius: 6px;
        outline: none;
        background: transparent;
        color: lighten(@primary-color, 24%);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;

        &:hover,
        &:focus {
          background: fade(contrast(@main-color), 10%);
        }
      }
    }

    .toast-enter-active,
    .toast-leave-active {
      transition: opacity 150ms, transform 150ms;
    }

    .toast-enter,
    .toast-leave-to {
      opacity: 0;
      transform: translate(-50%, 8px);
    }

    .debug-panel {
      position: relative;
      height: @debug-panel-height;
      border-top: 1px solid lighten(@main-color, 1%);

      .title {
        font-size: 10pt;
        color: fade(contrast(@main-color), 30%);
        padding: 10px;
      }

      .debug-actions {
        position: absolute;
        top: 7px;
        right: 10px;

        button {
          margin-left: 3px;
          width: 25px;
          height: 25px;
          border: none;
          border-radius: 100%;
          padding: 4px;
          background: fade(contrast(@main-color), 5%);
          cursor: pointer;
          outline: none;

          &:hover {
            background: @primary-color;
          }

          &:active {
            background: darken(@primary-color, 5%);
          }

          svg {
            fill: contrast(@main-color);
          }
        }
      }

      textarea {
        width: 100%;
        height: calc(100% - 38px);
        background: transparent;
        border: none;
        font-family: 'Consolas', 'Courier New', Courier, monospace;
        padding: 10px;
        color: #2FFF54;
        outline: none;
        resize: none;
      }
    }
  }

  .right {
    position: relative;
    width: 200px;
    background: lighten(@main-color, 3%);
    padding: 15px;

    .bottom-actions {
      position: absolute;
      bottom: 12px;
      left: 15px;
      right: 15px;
    }

    button {
      width: 100%;
    }
  }
}

.hide-dragging-item {
  opacity: 0;
}
.highlight-item {
  border: 1px solid @primary-color;
}
</style>
