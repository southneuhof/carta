import CarouselDemo from '../demos/carousel'
import AccordionDemo from '../demos/accordion'
import CardDemo from '../demos/card'
import DialogDemo from '../demos/dialog'
import ListItemDemo from '../demos/list-item'
import PopoverDemo from '../demos/popover'
import SheetDemo from '../demos/sheet'
import SkeletonDemo from '../demos/skeleton'
import TooltipDemo from '../demos/tooltip'

export default function ContainmentSection() {
  return (
    <section id="containment" aria-labelledby="containment-title" className="grid gap-5 pb-12">
      <h2 id="containment-title" className="m3-headline-large-emphasized mb-1">
        Containment
      </h2>
      <section className="component-panel" aria-labelledby="cards-title">
        <h3 id="cards-title" className="m3-title-large-emphasized">
          Cards
        </h3>
        <CardDemo />
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="component-panel" aria-labelledby="list-items-title">
          <h3 id="list-items-title" className="m3-title-large-emphasized">
            List items and dividers
          </h3>
          <ListItemDemo />
        </section>
        <section className="component-panel" aria-labelledby="skeleton-title">
          <h3 id="skeleton-title" className="m3-title-large-emphasized">
            Skeletons
          </h3>
          <SkeletonDemo />
        </section>
      </div>
      <section className="component-panel" aria-labelledby="surfaces-title">
        <h3 id="surfaces-title" className="m3-title-large-emphasized">
          Dialogs and sheets
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <DialogDemo asContents />
          <SheetDemo asContents />
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="component-panel" aria-labelledby="popover-tooltip-title">
          <h3 id="popover-tooltip-title" className="m3-title-large-emphasized">
            Popover and tooltips
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <PopoverDemo />
            <TooltipDemo asContents />
          </div>
        </section>
        <section className="component-panel" aria-labelledby="accordion-title">
          <h3 id="accordion-title" className="m3-title-large-emphasized">
            Accordion
          </h3>
          <AccordionDemo />
        </section>
      </div>
      <section className="component-panel" aria-labelledby="carousel-title">
        <h3 id="carousel-title" className="m3-title-large-emphasized">
          Carousels
        </h3>
        <CarouselDemo />
      </section>
    </section>
  )
}
