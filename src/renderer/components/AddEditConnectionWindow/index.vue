<template>
  <Window :title="title">
    <form class="conn-editor" novalidate @submit.prevent="save" @keydown.esc="onEscape">
      <header class="summary">
        <div class="summary-icon"><Icon icon="cloudDrive" size="26px"/></div>
        <div class="summary-text">
          <div class="summary-name">{{conn.name || 'New connection'}}</div>
          <div class="summary-target">{{target}}</div>
        </div>
        <div class="summary-drive">{{conn.mountPoint === 'auto' ? 'Auto' : conn.mountPoint}}</div>
      </header>

      <Tabs ref="tabs" class="editor-tabs">
        <Tab label="Connection" active>
          <div class="field" :class="{ invalid: visibleErrors.name }">
            <label for="conn-name">Name</label>
            <input id="conn-name" ref="name" class="control" type="text" placeholder="My development server" v-model="conn.name" @blur="touch('name')">
            <p v-if="visibleErrors.name" class="error">{{visibleErrors.name}}</p>
          </div>

          <h2>Server</h2>

          <div class="columns">
            <div class="field user" :class="{ invalid: visibleErrors.user }">
              <label for="conn-user">User</label>
              <input id="conn-user" ref="user" class="control" type="text" spellcheck="false" placeholder="root" v-model.trim="conn.user" @blur="touch('user')">
              <p v-if="visibleErrors.user" class="error">{{visibleErrors.user}}</p>
            </div>
            <div class="field" :class="{ invalid: visibleErrors.host }">
              <label for="conn-host">Host</label>
              <input id="conn-host" ref="host" class="control" type="text" spellcheck="false" placeholder="my.domain.com or IP" v-model.trim="conn.host" @blur="touch('host')">
              <p v-if="visibleErrors.host" class="error">{{visibleErrors.host}}</p>
            </div>
            <div class="field narrow" :class="{ invalid: visibleErrors.port }">
              <label for="conn-port">Port</label>
              <input id="conn-port" ref="port" class="control" type="text" placeholder="22" v-model.trim="conn.port" @blur="touch('port')">
              <p v-if="visibleErrors.port" class="error">{{visibleErrors.port}}</p>
            </div>
          </div>

          <div class="field">
            <label>Authentication</label>
            <div class="segmented" role="radiogroup" aria-label="Authentication">
              <label v-for="type in authTypes" :key="type.value" :class="{ selected: conn.authType === type.value }">
                <input type="radio" name="auth-type" :value="type.value" v-model="conn.authType" @change="authTypeChange">
                <span>{{type.label}}</span>
              </label>
            </div>
          </div>

          <div v-if="conn.authType === 'password'" class="field">
            <label for="conn-password">Password</label>
            <div class="control-group">
              <input id="conn-password" class="control" :type="showPassword ? 'text' : 'password'" spellcheck="false" v-model="conn.password">
              <button type="button" class="inline-action" @click="showPassword = !showPassword">{{showPassword ? 'Hide' : 'Show'}}</button>
            </div>
          </div>

          <p v-if="conn.authType === 'password-ask'" class="note">You'll be asked for the password each time you connect.</p>

          <div v-if="conn.authType === 'key-file'" class="field" :class="{ invalid: visibleErrors.keyFile }">
            <label for="conn-key">Private key file</label>
            <div class="control-group">
              <input id="conn-key" ref="keyFile" class="control" type="text" spellcheck="false" placeholder="C:\Users\me\.ssh\id_rsa" v-model="conn.keyFile" @blur="touch('keyFile')">
              <button type="button" class="inline-action" @click="selectPrivateKey">Browse</button>
            </div>
            <p v-if="visibleErrors.keyFile" class="error">{{visibleErrors.keyFile}}</p>
          </div>

          <h2>Mount</h2>

          <div class="columns">
            <div class="field">
              <label for="conn-folder">Remote path</label>
              <input id="conn-folder" class="control" type="text" spellcheck="false" placeholder="Home directory" v-model="conn.folder">
            </div>
            <div class="field narrow">
              <label for="conn-drive">Drive</label>
              <select id="conn-drive" class="control" v-model="conn.mountPoint">
                <option value="auto">Auto</option>
                <option v-for="drive in drives" :value="drive + ':'" :key="drive">{{drive}}:</option>
              </select>
            </div>
          </div>
        </Tab>

        <Tab label="Advanced">
          <ToggleRow label="Connect on startup" description="Mount this drive when the app starts." v-model="conn.advanced.connectOnStartup"/>
          <ToggleRow label="Reconnect automatically" description="Try to restore the connection if it drops." v-model="conn.advanced.reconnect"/>
          <ToggleRow label="Custom SSHFS options" description="Use your own options instead of the built-in mount defaults." v-model="conn.advanced.customCmdlOptionsEnabled"/>

          <CustomCmdlOptions v-if="conn.advanced.customCmdlOptionsEnabled" v-model="conn.advanced.customCmdlOptions"/>
        </Tab>
      </Tabs>

      <footer class="actions">
        <div v-if="isEditingMode" class="secondary-actions">
          <button type="button" class="action subtle" @click="duplicate">Duplicate</button>
          <button type="button" class="action subtle danger" @click="remove">Delete</button>
        </div>
        <button type="button" class="action" @click="cancel">Cancel</button>
        <button type="submit" class="action primary">{{isEditingMode ? 'Save changes' : 'Add connection'}}</button>
      </footer>
    </form>
  </Window>
</template>

<script>
import { remote } from 'electron'
import { v4 as uuid } from 'uuid'

import Window from '@/components/Window'
import Tabs from '@/components/Tabs/Tabs'
import Tab from '@/components/Tabs/Tab'
import ToggleRow from './ToggleRow'
import CustomCmdlOptions from './CustomCmdlOptions'
import Icon from '../Icon'

const windowManager = remote.require('electron-window-manager')

const defaultKeyFile = process.env.USERPROFILE + '\\.ssh\\id_rsa'

export default {
  name: 'add-edit-connection-window',

  components: {
    Window,
    Tabs,
    Tab,
    ToggleRow,
    CustomCmdlOptions,
    Icon
  },

  methods: {
    cancel () {
      windowManager.closeCurrent()
    },

    // Turns the form into a new connection, leaving the original untouched
    duplicate () {
      this.isEditingMode = false
      this.title = 'Duplicate Connection'
      this.initialConn = ''

      this.conn.uuid = uuid()
      this.conn.name += ' (copy)'
      this.conn.status = 'disconnected'
      this.conn.pid = null

      this.$refs.tabs.selectIndex(0)
      this.$nextTick(() => this.$refs.name.select())
    },

    // The main window deletes it, as it also offers to undo
    remove () {
      windowManager.bridge.emit('delete-connection', this.conn.uuid)

      windowManager.closeCurrent()
    },

    // Esc is easy to hit by accident, so it never throws away changes
    onEscape (event) {
      if (event.target.tagName !== 'SELECT' && JSON.stringify(this.conn) === this.initialConn) {
        this.cancel()
      }
    },

    touch (field) {
      this.$set(this.touched, field, true)
    },

    save () {
      const invalidFields = Object.keys(this.errors)

      if (invalidFields.length > 0) {
        invalidFields.forEach(this.touch)

        this.$refs.tabs.selectIndex(0)
        this.$nextTick(() => this.$refs[invalidFields[0]].focus())

        return
      }

      this.conn.port = Number(this.conn.port)

      // Don't keep a stored password that the selected method doesn't use
      if (this.conn.authType !== 'password') {
        this.conn.password = ''
      }

      this.conn.advanced.customCmdlOptions =
        this.conn.advanced.customCmdlOptions.filter(a => a.name !== '')

      if (this.isEditingMode) {
        this.$store.dispatch('UPDATE_CONNECTION', this.conn)
      } else {
        this.$store.dispatch('ADD_CONNECTION', this.conn)
      }

      windowManager.closeCurrent()
    },

    authTypeChange () {
      this.showPassword = false

      if (!this.conn.keyFile) {
        this.conn.keyFile = defaultKeyFile
      }
    },

    selectPrivateKey () {
      const file = remote.dialog.showOpenDialog({
        title: 'Select private key',
        properties: ['openFile'],
        defaultPath: process.env.USERPROFILE + '\\.ssh\\'
      })

      if (file && file.length > 0) {
        this.conn.keyFile = file[0]
      }
    }
  },

  computed: {
    target () {
      const { user, host, port, folder } = this.conn

      if (!host) {
        return 'Enter the server details below'
      }

      return `${user ? user + '@' : ''}${host}${String(port) === '22' ? '' : ':' + port}  ${folder}`
    },

    // Keys follow the order of the fields on screen and match their refs
    errors () {
      const errors = {}
      const { name, host, port, user, authType, keyFile } = this.conn

      if (!name.trim()) {
        errors.name = 'Enter a name'
      }

      if (!user) {
        errors.user = 'Enter a user name'
      }

      if (!host) {
        errors.host = 'Enter a host name or IP address'
      }

      if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
        errors.port = '1 to 65535'
      }

      if (authType === 'key-file' && !keyFile) {
        errors.keyFile = 'Select a private key file'
      }

      return errors
    },

    visibleErrors () {
      const visible = {}

      Object.keys(this.errors).filter(field => this.touched[field]).forEach(field => {
        visible[field] = this.errors[field]
      })

      return visible
    }
  },

  data () {
    return {
      isEditingMode: false,

      title: 'Add Connection',
      drives: 'DEFGHIJKLMNOPQRSTUVWXYZ',
      authTypes: [
        { value: 'password', label: 'Password' },
        { value: 'password-ask', label: 'Ask each time' },
        { value: 'key-file', label: 'Private key' }
      ],

      showPassword: false,
      touched: {},
      initialConn: '',

      conn: {
        uuid: uuid(),
        name: '',
        host: '',
        port: 22,
        user: '',
        folder: '/',
        authType: 'password',
        password: '',
        keyFile: defaultKeyFile,
        key: '',
        mountPoint: 'auto',
        status: 'disconnected',
        pid: 0,
        advanced: {
          customCmdlOptionsEnabled: false,
          customCmdlOptions: [],
          connectOnStartup: false,
          reconnect: false
        }
      }
    }
  },

  mounted () {
    if (this.$route.name === 'edit-connection') {
      this.isEditingMode = true

      this.title = 'Edit Connection'

      const conn = this.$store.state.Data.connections.find(a => a.uuid === this.$route.params.uuid)

      // Edit a copy, so nothing reaches the store before saving
      this.conn = JSON.parse(JSON.stringify(conn))
    }

    this.initialConn = JSON.stringify(this.conn)

    this.$refs.name.focus()
  }
}
</script>

<style lang="less">
// Not scoped: the form controls are shared with the child components of this window
.conn-editor {
  @text: contrast(@main-color);
  @accent: lighten(@primary-color, 8%);
  @error: #ff7b86;

  display: flex;
  flex-direction: column;
  height: 100%;
  color: @text;
  font-size: 13px;

  .summary {
    display: flex;
    align-items: center;
    padding: 18px 24px 14px;
  }

  .summary-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 44px;
    height: 44px;
    margin-right: 14px;
    border-radius: 12px;
    background: fade(@primary-color, 18%);

    svg {
      fill: lighten(@primary-color, 18%);
    }
  }

  .summary-text {
    flex: 1;
    min-width: 0;
  }

  .summary-name,
  .summary-target {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .summary-name {
    font-size: 17px;
    font-weight: 600;
    line-height: 24px;
  }

  .summary-target {
    color: fade(@text, 60%);
    line-height: 18px;
  }

  .summary-drive {
    margin-left: 14px;
    padding: 4px 10px;
    border-radius: 6px;
    background: fade(@text, 8%);
    font-weight: 600;
  }

  .editor-tabs {
    flex: 1;
    min-height: 0;
  }

  h2 {
    margin: 16px 0 10px;
    padding-top: 14px;
    border-top: 1px solid fade(@text, 8%);
    font-size: 14px;
    font-weight: 600;
  }

  .columns {
    display: flex;

    .field {
      flex: 1;
      min-width: 0;
    }

    .field.user {
      flex: 0 0 140px;
      margin-right: 12px;
    }

    .field.narrow {
      flex: 0 0 96px;
      margin-left: 12px;
    }
  }

  .field {
    margin-bottom: 12px;

    > label {
      display: block;
      margin-bottom: 5px;
      color: fade(@text, 72%);
      font-size: 12px;
    }

    .error {
      margin-top: 4px;
      color: @error;
      font-size: 12px;
    }

    &.invalid .control {
      border-color: @error;
    }
  }

  .note {
    margin-bottom: 12px;
    color: fade(@text, 60%);
  }

  .control {
    width: 100%;
    height: 36px;
    padding: 0 12px;
    border: 1px solid fade(@text, 14%);
    border-radius: 8px;
    outline: none;
    background-color: fade(#000, 18%);
    color: @text;
    font-size: 13px;
    transition: border-color 120ms, box-shadow 120ms;

    &::placeholder {
      color: fade(@text, 35%);
    }

    &:hover {
      border-color: fade(@text, 26%);
    }

    &:focus {
      border-color: @accent;
      box-shadow: 0 0 0 3px fade(@primary-color, 28%);
    }
  }

  select.control {
    padding-right: 30px;
    -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23b8bcc4' stroke-width='1.5'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;

    option {
      background: @main-color;
      color: @text;

      &:disabled {
        color: fade(@text, 35%);
      }
    }
  }

  .control-group {
    position: relative;

    .control {
      padding-right: 76px;
    }
  }

  .inline-action {
    position: absolute;
    top: 4px;
    right: 4px;
    height: 28px;
    padding: 0 10px;
    border: none;
    border-radius: 6px;
    outline: none;
    background: transparent;
    color: lighten(@primary-color, 20%);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;

    &:hover,
    &:focus {
      background: fade(@text, 10%);
    }
  }

  .segmented {
    display: flex;
    padding: 3px;
    border-radius: 9px;
    background: fade(#000, 24%);

    label {
      position: relative;
      flex: 1;
      cursor: pointer;
    }

    input {
      position: absolute;
      opacity: 0;
    }

    span {
      display: block;
      border-radius: 6px;
      color: fade(@text, 70%);
      line-height: 30px;
      text-align: center;
      transition: background-color 120ms;
    }

    label:hover span {
      color: @text;
    }

    .selected span {
      background: fade(@text, 14%);
      color: @text;
      font-weight: 600;
    }

    input:focus + span {
      box-shadow: 0 0 0 2px @accent;
    }
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    padding: 14px 24px;
    border-top: 1px solid fade(@text, 8%);
  }

  .secondary-actions {
    margin-right: auto;
    margin-left: -12px;
  }

  .action {
    height: 36px;
    min-width: 92px;
    margin-left: 10px;
    padding: 0 18px;
    border: none;
    border-radius: 8px;
    outline: none;
    background: fade(@text, 9%);
    color: @text;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 120ms;

    &:hover {
      background: fade(@text, 15%);
    }

    &:focus {
      box-shadow: 0 0 0 2px lighten(@primary-color, 22%);
    }

    &.subtle {
      min-width: 0;
      margin-left: 0;
      padding: 0 12px;
      background: transparent;
      color: fade(@text, 75%);

      &:hover {
        background: fade(@text, 10%);
        color: @text;
      }
    }

    &.danger {
      color: @error;

      &:hover {
        background: fade(@danger-color, 20%);
        color: @error;
      }
    }

    &.primary {
      background: darken(@primary-color, 4%);
      color: #fff;

      &:hover {
        background: @primary-color;
      }
    }
  }
}
</style>
