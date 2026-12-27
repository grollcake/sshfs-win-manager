<template>
  <label class="toggle-row">
    <span class="text">
      <span class="label">{{label}}</span>
      <span class="description">{{description}}</span>
    </span>
    <input type="checkbox" :checked="value" @change="$emit('input', $event.target.checked)">
    <span class="switch"></span>
  </label>
</template>

<script>
export default {
  name: 'ToggleRow',

  props: {
    label: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: false,
      default: ''
    },
    value: {
      type: Boolean,
      required: false,
      default: false
    }
  }
}
</script>

<style lang="less" scoped>
.toggle-row {
  position: relative;
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid fade(contrast(@main-color), 8%);
  cursor: pointer;

  .text {
    flex: 1;
    margin-right: 20px;
  }

  .label,
  .description {
    display: block;
    line-height: 19px;
  }

  .label {
    font-weight: 600;
  }

  .description {
    color: fade(contrast(@main-color), 60%);
    font-size: 12px;
  }

  input {
    position: absolute;
    right: 0;
    opacity: 0;
  }

  .switch {
    position: relative;
    flex: 0 0 40px;
    height: 22px;
    border-radius: 11px;
    background: fade(contrast(@main-color), 20%);
    transition: background-color 150ms;

    &::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #fff;
      transition: transform 150ms;
    }
  }

  input:checked + .switch {
    background: @primary-color;

    &::after {
      transform: translateX(18px);
    }
  }

  input:focus + .switch {
    box-shadow: 0 0 0 3px fade(@primary-color, 40%);
  }
}
</style>
