import CheckboxDemo from '../demos/checkbox'
import ChipDemo from '../demos/chip'
import ComboboxDemo from '../demos/combobox'
import RadioGroupDemo from '../demos/radio-group'
import SelectDemo from '../demos/select'
import SliderDemo from '../demos/slider'
import SwitchDemo from '../demos/switch'
import TextFieldDemo from '../demos/text-field'
import TextareaDemo from '../demos/textarea'

export default function SelectionSection() {
  return (
    <section id="selection" aria-labelledby="selection-title" className="grid gap-5 pb-12">
      <h2 id="selection-title" className="m3-headline-large-emphasized mb-1">
        Selection
      </h2>
      <section className="component-panel" aria-labelledby="text-fields-title">
        <h3 id="text-fields-title" className="m3-title-large-emphasized">
          Text fields
        </h3>
        <TextFieldDemo />
      </section>
      <section className="component-panel" aria-labelledby="textareas-title">
        <h3 id="textareas-title" className="m3-title-large-emphasized">
          Textareas
        </h3>
        <TextareaDemo />
      </section>
      <section className="component-panel" aria-labelledby="choice-controls-title">
        <h3 id="choice-controls-title" className="m3-title-large-emphasized">
          Checkboxes, radio buttons, and switches
        </h3>
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <CheckboxDemo />
          <RadioGroupDemo />
          <SwitchDemo />
        </div>
      </section>
      <section className="component-panel" aria-labelledby="chips-title">
        <h3 id="chips-title" className="m3-title-large-emphasized">
          Chips
        </h3>
        <ChipDemo />
      </section>
      <section className="component-panel" aria-labelledby="selects-title">
        <h3 id="selects-title" className="m3-title-large-emphasized">
          Select
        </h3>
        <SelectDemo />
      </section>
      <section className="component-panel" aria-labelledby="comboboxes-title">
        <h3 id="comboboxes-title" className="m3-title-large-emphasized">
          Combobox
        </h3>
        <ComboboxDemo />
      </section>
      <section className="component-panel" aria-labelledby="sliders-title">
        <h3 id="sliders-title" className="m3-title-large-emphasized">
          Sliders
        </h3>
        <SliderDemo />
      </section>
    </section>
  )
}
