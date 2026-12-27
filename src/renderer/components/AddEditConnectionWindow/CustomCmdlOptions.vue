<template>
  <div class="custom-options">
    <p v-if="value.length === 0" class="empty">No options yet. SSHFS will run without the built-in mount defaults.</p>

    <div v-for="param in value" :key="param.uuid" class="option">
      <div class="option-row">
        <select class="control" aria-label="Option" v-model="param.name" @input="emmitChanges" @change="paramNameChange(param)">
          <option value="" disabled>Select an option</option>
          <option v-for="option in options" :key="option.name" :value="option.name" :disabled="isUsed(option.name, param)">{{option.name}}</option>
        </select>
        <input v-if="param.name && getOption(param.name).type !== 'bool'" class="control" type="text" spellcheck="false" placeholder="Value" aria-label="Value" v-model="param.value" @input="emmitChanges">
        <button type="button" class="remove" aria-label="Remove option" @click="removeParam(param)">
          <Icon icon="trashCan" size="20px"/>
        </button>
      </div>

      <p v-if="getOption(param.name).description" class="description">{{getOption(param.name).description}}</p>
    </div>

    <button type="button" class="action add" @click="addParam" :disabled="hasEmptyParam">Add option</button>
  </div>
</template>

<script>
import { v4 as uuid } from 'uuid'

import Icon from '@/components/Icon'

import SshfsParamsList from '@/SshfsParamsList'

export default {
  name: 'CustomCmdlOptions',

  components: {
    Icon
  },

  props: {
    value: {
      type: Array,
      required: false,
      default: []
    }
  },

  methods: {
    addParam () {
      if (!this.hasEmptyParam) {
        this.value.push({
          uuid: uuid(),
          name: '',
          value: ''
        })
      }

      this.emmitChanges()
    },

    removeParam (param) {
      this.value.splice(this.value.findIndex(a => a.uuid === param.uuid), 1)

      this.emmitChanges()
    },

    isUsed (name, currentParam) {
      return this.value.some(a => a !== currentParam && a.name === name)
    },

    getOption (name) {
      let option = this.options.find(a => a.name === name)

      if (!option) {
        option = {
          name: '',
          type: 'string',
          description: ''
        }
      }

      return option
    },

    emmitChanges () {
      this.$emit('input', this.value)
    },

    paramNameChange (param) {
      param.value = ''
    }
  },

  computed: {
    hasEmptyParam () {
      return this.value.find(a => a.name === '')
    }
  },

  data () {
    return {
      options: SshfsParamsList.sort((a, b) => a.name > b.name ? 1 : (a.name < b.name ? -1 : 0))
    }
  }
}
</script>

<style lang="less" scoped>
.custom-options {
  padding: 14px 0;

  .empty,
  .description {
    color: fade(contrast(@main-color), 60%);
  }

  .option {
    margin-bottom: 12px;
  }

  .option-row {
    display: flex;

    .control {
      flex: 1;
      min-width: 0;
      margin-right: 8px;
    }
  }

  .description {
    margin-top: 5px;
    font-size: 12px;
  }

  .remove {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 36px;
    height: 36px;
    border: none;
    border-radius: 8px;
    outline: none;
    background: transparent;
    fill: fade(contrast(@main-color), 60%);
    cursor: pointer;

    &:hover,
    &:focus {
      background: fade(@danger-color, 20%);
      fill: #ff7b86;
    }
  }

  .empty {
    margin-bottom: 12px;
  }

  .add {
    margin-left: 0;

    &:disabled {
      opacity: 0.4;
      cursor: default;
    }
  }
}
</style>
