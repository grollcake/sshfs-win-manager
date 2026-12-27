<template>
  <div class="item">
    <div class="grip" title="Drag to reorder">
      <Icon icon="grip"/>
    </div>

    <div class="icon">
      <Icon icon="cloudDrive"/>
    </div>

    <div class="info">
      <div class="title">{{conn.name}}</div>

      <div class="details">
        <span class="local-path">
          {{mountPointLabel}}
        </span>

        <span class="sep">•</span>
        {{conn.host}}
        <span class="sep">•</span>
        {{conn.folder}}
      </div>
    </div>

    <button type="button" class="edit" :disabled="isBusy" :title="isBusy ? 'Disconnect to edit' : 'Edit'" aria-label="Edit" @click="$emit('edit', conn)">
      <Icon icon="pen"/>
    </button>

    <div class="controls">
      <button :class="{ 'success': isConnected, 'connecting-disconnecting': isConnectingOrDisconnecting }" :disabled="isConnectingOrDisconnecting" @click="$emit(isConnected ? 'disconnect' : 'connect', conn)">
        <svg v-show="isConnectingOrDisconnecting" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
          <circle cx="50" cy="50" fill="none" stroke-width="10" r="35" stroke-dasharray="164.93361431346415 56.97787143782138" transform="rotate(108.558 50 50)">
            <animateTransform attributeName="transform" type="rotate" repeatCount="indefinite" dur="1s" values="0 50 50;360 50 50" keyTimes="0;1"></animateTransform>
          </circle>
        </svg>
        
        <Icon v-show="!isConnectingOrDisconnecting" :icon="isConnected ? 'plugConnected' : 'plugDisconnected'"/>
      </button>
    </div>
  </div>
</template>

<script>
import Icon from '@/components/Icon'

export default {
  name: 'connection-item',

  components: {
    Icon
  },

  props: {
    conn: {
      type: Object,
      required: true
    }
  },

  computed: {
    isConnected () {
      return this.conn.status === 'connected'
    },

    isConnectingOrDisconnecting () {
      return this.conn.status === 'connecting' || this.conn.status === 'disconnecting'
    },

    isBusy () {
      return this.isConnected || this.isConnectingOrDisconnecting
    },

    mountPointLabel () {
      if (this.isConnected && this.conn.mountPoint === 'auto') {
        return `Auto (${this.conn.preferredMountPoint})`
      } else if (this.conn.mountPoint === 'auto') {
        return 'Auto'
      } else {
        return this.conn.mountPoint
      }
    }
  }
}
</script>

<style lang="less" scoped>
@list-item-height: 80px;
@list-control-button-size: 50px;

.item {
  display: flex;
  padding: 6px;
  height: @list-item-height;
  transition: background-color 200ms;

  &:hover {
    background-color: fade(contrast(@main-color), 3%);

    .grip {
      opacity: 1;
    }
  }

  &:hover .edit:enabled,
  .edit:focus {
    opacity: 1;
  }

  > div {
    flex: 1;
    overflow: hidden;
  }

  .grip {
    flex: 0 0 24px;
    text-align: center;
    margin: auto 0;
    opacity: 0;
    transition: opacity 120ms;
    cursor: ns-resize;

    svg {
      fill: fade(contrast(@main-color), 40%);
      width: 18px;
    }
  }

  .icon {
    flex: 0 0 @list-item-height;
    text-align: center;
    margin: auto 0;

    svg {
      fill: fade(contrast(@main-color), 20%);
      width: 40px;
    }
  }

  .info {
    margin: auto 0;

    .sep {
      opacity: 0.4;
      margin: 0 3px;
    }

    .title {
      color: fade(contrast(@main-color), 90%);
      font-size: 13pt;
      max-width: 400px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .details {
      color: fade(contrast(@main-color), 55%);
      font-size: 11pt;
      margin-top: 5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .local-path {
      display: inline-block;
      background: fade(contrast(@main-color), 20%);
      min-width: 20px;
      max-width: 100px;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: center;
      vertical-align: middle;
      border-radius: 50px;
      padding: 2px 6px;
      font-size: 10pt;
      color: @main-color;
      font-weight: bold;
    }
  }

  .edit {
    flex: 0 0 36px;
    height: 36px;
    margin: auto 6px auto 12px;
    padding: 8px;
    border: none;
    border-radius: 8px;
    outline: none;
    background: transparent;
    fill: fade(contrast(@main-color), 80%);
    opacity: 0.5;
    transition: opacity 120ms;
    cursor: pointer;

    &:hover,
    &:focus {
      background: fade(contrast(@main-color), 10%);
      fill: contrast(@main-color);
    }

    &:disabled {
      opacity: 0.15;
      background: transparent;
      cursor: default;
    }
  }

  .controls {
    margin: auto 0;
    margin-right: 15px;
    flex: 0 0;
    white-space: nowrap;
    overflow: visible;

    button {
      width: @list-control-button-size;
      height: @list-control-button-size;
      border: none;
      background: fade(contrast(@main-color), 5%);
      border-radius: 100%;
      padding: 10px;
      outline: none;
      cursor: pointer;
      margin-left: 6px;
      fill: contrast(@main-color);

      &:hover {
        background: @primary-color;

        svg {
          fill: contrast(@primary-color);
        }
      }

      &:active {
        background: darken(@primary-color, 5%);
      }

      &.success {
        background: @success-color;
        fill: contrast(@success-color);

        &:hover {
          background: lighten(@success-color, 10%);
        }

        &:active {
          background: darken(@success-color, 10%);
        }
      }

      &.connecting-disconnecting {
        cursor: default;

        &:hover {
          background: fade(contrast(@main-color), 5%);
        }

        svg {
          stroke: lighten(@primary-color, 20%);
        }
      }
    }
  }
}
</style>
