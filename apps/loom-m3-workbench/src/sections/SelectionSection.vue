<script setup lang="ts">
import CheckboxDemo from '../demos/checkbox.vue'
import ChipDemo from '../demos/chip.vue'
import ComboboxDemo from '../demos/combobox.vue'
import RadioGroupDemo from '../demos/radio-group.vue'
import SelectDemo from '../demos/select.vue'
import SliderDemo from '../demos/slider.vue'
import SwitchDemo from '../demos/switch.vue'
import TextFieldDemo from '../demos/text-field.vue'
import TextareaDemo from '../demos/textarea.vue'
</script>

<template>
  <section id="selection" aria-labelledby="selection-title" class="grid gap-5 pb-12">
    <h2 id="selection-title" class="m3-headline-large-emphasized mb-1">Selection</h2>

    <section class="component-panel" aria-labelledby="text-fields-title">
      <h3 id="text-fields-title" class="m3-title-large-emphasized">Text fields</h3>
      <TextFieldDemo />
    </section>

    <section class="component-panel" aria-labelledby="textareas-title">
      <h3 id="textareas-title" class="m3-title-large-emphasized">Textareas</h3>
      <TextareaDemo />
    </section>

    <section class="component-panel" aria-labelledby="choice-controls-title">
      <h3 id="choice-controls-title" class="m3-title-large-emphasized">Checkboxes, radio buttons, and switches</h3>
      <div class="grid items-start gap-6 lg:grid-cols-3">
        <CheckboxDemo />
        <RadioGroupDemo />
        <SwitchDemo />
      </div>
    </section>

    <section class="component-panel" aria-labelledby="chips-title">
      <h3 id="chips-title" class="m3-title-large-emphasized">Chips</h3>
      <ChipDemo />
    </section>

    <section class="component-panel" aria-labelledby="selects-title">
      <h3 id="selects-title" class="m3-title-large-emphasized">Select</h3>
      <SelectDemo />
    </section>

    <section class="component-panel" aria-labelledby="comboboxes-title">
      <h3 id="comboboxes-title" class="m3-title-large-emphasized">Combobox</h3>
      <ComboboxDemo />
    </section>
    <section class="component-panel" aria-labelledby="sliders-title">
      <h3 id="sliders-title" class="m3-title-large-emphasized">Sliders</h3>
      <SliderDemo />
    </section>
  </section>
</template>
