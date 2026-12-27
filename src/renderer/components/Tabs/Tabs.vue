<template>
  <div class="tabs-container">
    <div class="tabs-selector">
      <button type="button" v-for="tab in tabs" :key="tab.label" class="tab-selector" :class="{'tab-selector--selected': tab.isActive}" @click="select(tab)">
        {{tab.label}}
      </button>
    </div>

    <slot></slot>
  </div>
</template>

<script>
export default {
  name: 'Tabs',

  methods: {
    select (tab) {
      this.tabs.forEach(tab => {
        tab.isActive = false
      })

      tab.isActive = true
    },

    selectIndex (index) {
      this.select(this.tabs[index])
    }
  },

  data () {
    return {
      tabs: []
    }
  },

  mounted () {
    this.$children.forEach(tab => {
      this.tabs.push(tab)
    })
  }
}
</script>

<style lang="less" scoped>
.tabs-container {
  display: flex;
  flex-direction: column;

  .tabs-selector {
    flex: none;
    padding: 0 24px;
    border-bottom: 1px solid fade(contrast(@main-color), 8%);

    .tab-selector {
      height: 38px;
      margin-right: 22px;
      border: none;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: fade(contrast(@main-color), 60%);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      outline: none;

      &:hover,
      &:focus {
        color: contrast(@main-color);
      }

      &--selected {
        border-bottom-color: lighten(@primary-color, 8%);
        color: contrast(@main-color);
      }
    }
  }
}
</style>
