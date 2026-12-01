import ShapeLibraryDemo from '../demos/shape-library'
import { useState } from 'react'
import { cn } from '@southneuhof/loom-m3-core'
import './TokensSection.css'

export default function TokensSection() {
  const colorGroups = [
    { title: 'Accent and error', roles: ['primary', 'secondary', 'tertiary', 'error'] },
    { title: 'Semantic extension', roles: ['info', 'success', 'warning'] },
  ]

  const fixedRoles = ['primary', 'secondary', 'tertiary']

  const surfaceRoles = [
    'surface-container-lowest',
    'surface-container-low',
    'surface-container',
    'surface-container-high',
    'surface-container-highest',
  ]

  const supportingRoles = ['surface-tint', 'shadow', 'scrim']

  const typeRoles = [
    {
      name: 'Display large',
      sample: 'Aa',
      standard: 'm3-display-large',
      emphasized: 'm3-display-large-emphasized',
    },
    {
      name: 'Display medium',
      sample: 'Aa',
      standard: 'm3-display-medium',
      emphasized: 'm3-display-medium-emphasized',
    },
    {
      name: 'Display small',
      sample: 'Aa',
      standard: 'm3-display-small',
      emphasized: 'm3-display-small-emphasized',
    },
    {
      name: 'Headline large',
      sample: 'Color roles',
      standard: 'm3-headline-large',
      emphasized: 'm3-headline-large-emphasized',
    },
    {
      name: 'Headline medium',
      sample: 'Color roles',
      standard: 'm3-headline-medium',
      emphasized: 'm3-headline-medium-emphasized',
    },
    {
      name: 'Headline small',
      sample: 'Color roles',
      standard: 'm3-headline-small',
      emphasized: 'm3-headline-small-emphasized',
    },
    {
      name: 'Title large',
      sample: 'Tonal palette',
      standard: 'm3-title-large',
      emphasized: 'm3-title-large-emphasized',
    },
    {
      name: 'Title medium',
      sample: 'Tonal palette',
      standard: 'm3-title-medium',
      emphasized: 'm3-title-medium-emphasized',
    },
    {
      name: 'Title small',
      sample: 'Tonal palette',
      standard: 'm3-title-small',
      emphasized: 'm3-title-small-emphasized',
    },
    {
      name: 'Body large',
      sample: 'Text on a surface.',
      standard: 'm3-body-large',
      emphasized: 'm3-body-large-emphasized',
    },
    {
      name: 'Body medium',
      sample: 'Text on a surface.',
      standard: 'm3-body-medium',
      emphasized: 'm3-body-medium-emphasized',
    },
    {
      name: 'Body small',
      sample: 'Text on a surface.',
      standard: 'm3-body-small',
      emphasized: 'm3-body-small-emphasized',
    },
    {
      name: 'Label large',
      sample: 'Apply theme',
      standard: 'm3-label-large',
      emphasized: 'm3-label-large-emphasized',
    },
    {
      name: 'Label medium',
      sample: 'Apply theme',
      standard: 'm3-label-medium',
      emphasized: 'm3-label-medium-emphasized',
    },
    {
      name: 'Label small',
      sample: 'Apply theme',
      standard: 'm3-label-small',
      emphasized: 'm3-label-small-emphasized',
    },
  ]

  const shapes = [
    { name: 'none', size: '0 px', style: 'rounded-m3-none' },
    { name: 'xs', size: '4 px', style: 'rounded-m3-xs' },
    { name: 'sm', size: '8 px', style: 'rounded-m3-sm' },
    { name: 'md', size: '12 px', style: 'rounded-m3-md' },
    { name: 'lg', size: '16 px', style: 'rounded-m3-lg' },
    { name: 'lg-increased', size: '20 px', style: 'rounded-m3-lg-increased' },
    { name: 'xl', size: '28 px', style: 'rounded-m3-xl' },
    { name: 'xl-increased', size: '32 px', style: 'rounded-m3-xl-increased' },
    { name: 'xxl', size: '48 px', style: 'rounded-m3-xxl' },
    { name: 'full', size: '9999 px', style: 'rounded-m3-full' },
  ]

  const elevations = [
    'shadow-elevation-0',
    'shadow-elevation-1',
    'shadow-elevation-2',
    'shadow-elevation-3',
    'shadow-elevation-4',
    'shadow-elevation-5',
  ]

  const springGroups = [
    {
      name: 'Spatial',
      kind: 'spatial',
      springs: [
        { key: 'fast-spatial', name: 'Fast', duration: '350 ms' },
        { key: 'default-spatial', name: 'Default', duration: '500 ms' },
        { key: 'slow-spatial', name: 'Slow', duration: '650 ms' },
      ],
    },
    {
      name: 'Effects',
      kind: 'effects',
      springs: [
        { key: 'fast-effects', name: 'Fast', duration: '150 ms' },
        { key: 'default-effects', name: 'Default', duration: '200 ms' },
        { key: 'slow-effects', name: 'Slow', duration: '300 ms' },
      ],
    },
  ]

  const [activeSprings, setActiveSprings] = useState(new Set<string>())
  const [showDragging, setShowDragging] = useState(false)
  const [targetSelected, setTargetSelected] = useState(false)

  function toggleSpring(key: string): void {
    setActiveSprings(current => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <>
      <header className="tokens-intro rounded-m3-xl-increased bg-primary-container text-on-primary-container">
        <h1>Design tokens</h1>
        <p className="m3-title-medium">Material 3 baseline and Expressive scales</p>
        <div className="palette-shapes" aria-hidden="true">
          <span className="bg-primary" />
          <span className="bg-secondary" />
          <span className="bg-tertiary" />
        </div>
      </header>
      <section id="color" className="token-section" aria-labelledby="color-title">
        <h2 id="color-title" className="m3-headline-large-emphasized">
          Color roles
        </h2>
        {colorGroups.map(group => (
          <div key={group.title} className="token-group">
            <h3 className="m3-title-medium-emphasized">{group.title}</h3>
            <div className="swatch-grid">
              {group.roles.map(role => (
                <div key={role} className="swatch-pair rounded-m3-lg">
                  {[role, `${role}-container`].map(fill => (
                    <div
                      key={fill}
                      className="swatch-role"
                      style={{
                        backgroundColor: `var(--md-sys-color-${fill})`,
                        color: `var(--md-sys-color-on-${fill})`,
                      }}
                    >
                      <span className="m3-title-medium-emphasized">{fill}</span>
                      <span className="m3-label-medium">on-{fill}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="token-group">
          <h3 className="m3-title-medium-emphasized">Fixed roles</h3>
          <div className="swatch-grid">
            {fixedRoles.map(role => (
              <div key={role} className="swatch-pair rounded-m3-lg">
                {['fixed', 'fixed-dim'].map((suffix, index) => (
                  <div
                    key={suffix}
                    className="swatch-role"
                    style={{
                      backgroundColor: `var(--md-sys-color-${role}-${suffix})`,
                      color: `var(--md-sys-color-on-${role}-fixed${index === 1 ? '-variant' : ''})`,
                    }}
                  >
                    <span className="m3-title-medium-emphasized">
                      {role}-{suffix}
                    </span>
                    <span className="m3-label-medium">
                      on-{role}-fixed{index === 1 ? '-variant' : ''}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="token-group">
          <h3 className="m3-title-medium-emphasized">Surface hierarchy</h3>
          <div className="surface-grid rounded-m3-lg">
            {surfaceRoles.map(role => (
              <div
                key={role}
                className="swatch-role"
                style={{ backgroundColor: `var(--md-sys-color-${role})` }}
              >
                <span className="m3-label-medium">{role}</span>
              </div>
            ))}
          </div>
          <div className="swatch-grid">
            <div className="swatch-role rounded-m3-lg bg-background text-on-background">
              <span className="m3-title-medium">background</span>
              <span className="m3-label-medium">on-background</span>
            </div>
            <div className="swatch-role rounded-m3-lg bg-surface-variant text-on-surface-variant">
              <span className="m3-title-medium">surface-variant</span>
              <span className="m3-label-medium">on-surface-variant</span>
            </div>
            <div className="swatch-role rounded-m3-lg bg-surface-dim">
              <span className="m3-title-medium">surface-dim</span>
              <span className="m3-label-medium">on-surface</span>
            </div>
            <div className="swatch-role rounded-m3-lg bg-surface-bright">
              <span className="m3-title-medium">surface-bright</span>
              <span className="m3-label-medium">on-surface</span>
            </div>
          </div>
        </div>
        <div className="token-group">
          <h3 className="m3-title-medium-emphasized">Outline and inverse</h3>
          <div className="swatch-grid">
            <div className="swatch-role outline-swatch rounded-m3-lg border-outline">
              <span className="m3-title-medium">outline</span>
            </div>
            <div className="swatch-role outline-swatch rounded-m3-lg border-outline-variant">
              <span className="m3-title-medium">outline-variant</span>
            </div>
            <div className="swatch-role rounded-m3-lg bg-inverse-surface text-inverse-on-surface">
              <span className="m3-title-medium">inverse-surface</span>
              <span className="m3-label-medium">inverse-on-surface</span>
            </div>
            <div className="swatch-role rounded-m3-lg bg-inverse-primary">
              <span className="inverse-primary-label m3-title-medium bg-inverse-surface text-inverse-on-surface">
                inverse-primary
              </span>
            </div>
          </div>
          <div className="supporting-roles">
            {supportingRoles.map(role => (
              <div key={role} className="supporting-role m3-label-large">
                <span style={{ backgroundColor: `var(--md-sys-color-${role})` }} />
                {role}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="typography" className="token-section" aria-labelledby="type-title">
        <h2 id="type-title" className="m3-headline-large-emphasized">
          Typography scale
        </h2>
        <table className="type-table">
          <thead className="m3-label-large">
            <tr>
              <th scope="col">Role</th>
              <th scope="col">Standard</th>
              <th scope="col">Emphasized</th>
            </tr>
          </thead>
          <tbody>
            {typeRoles.map(role => (
              <tr key={role.name}>
                <th scope="row" className="m3-label-medium">
                  {role.name}
                </th>
                <td className={cn(role.standard)}>{role.sample}</td>
                <td className={cn(role.emphasized)}>{role.sample}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section id="shape" className="token-section" aria-labelledby="shape-title">
        <h2 id="shape-title" className="m3-headline-large-emphasized">
          Shape scale
        </h2>
        <div className="shape-grid">
          {shapes.map(shape => (
            <figure key={shape.name}>
              <div className={cn('shape-sample bg-tertiary-container', shape.style)} />
              <figcaption className="m3-label-large">
                {shape.name}
                <span className="m3-label-medium text-on-surface-variant">{shape.size}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section id="shape-library" className="token-section" aria-labelledby="shape-library-title">
        <h2 id="shape-library-title" className="m3-headline-large-emphasized">Shape library</h2>
        <ShapeLibraryDemo />
      </section>
      <section id="elevation" className="token-section" aria-labelledby="elevation-title">
        <h2 id="elevation-title" className="m3-headline-large-emphasized">
          Elevation levels
        </h2>
        <div className="elevation-grid rounded-m3-xl bg-surface-container">
          {elevations.map((elevation, level) => (
            <div
              key={elevation}
              className={cn(
                'elevation-sample rounded-m3-lg bg-surface-container-low m3-label-large',
                elevation,
              )}
            >
              {' '}
              Level {level}
            </div>
          ))}
        </div>
      </section>
      <section id="motion" className="token-section" aria-labelledby="motion-title">
        <h2 id="motion-title" className="m3-headline-large-emphasized">
          Motion physics
        </h2>
        <div className="motion-grid">
          {springGroups.map(group => (
            <div key={group.kind} className="motion-group rounded-m3-xl bg-surface-container-low">
              <h3 className="m3-title-medium-emphasized">{group.name}</h3>
              {group.springs.map(spring => (
                <div key={spring.key} className="motion-row">
                  <button
                    type="button"
                    className="m3-label-large m3-state-layer m3-focus-ring"
                    aria-label={`${group.name} ${spring.name}`}
                    aria-pressed={activeSprings.has(spring.key)}
                    onClick={() => toggleSpring(spring.key)}
                  >
                    {spring.name}
                  </button>
                  <div className="motion-track" aria-hidden="true">
                    <span
                      className={cn('motion-bar', { 'motion-bar-extended': activeSprings.has(spring.key) })}
                      style={{
                        transitionTimingFunction: `var(--md-sys-motion-spring-${spring.key})`,
                        transitionDuration: `var(--md-sys-motion-spring-${spring.key}-duration)`,
                      }}
                    />
                  </div>
                  <span className="motion-duration m3-label-medium">{spring.duration}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
      <section id="states" className="token-section" aria-labelledby="states-title">
        <h2 id="states-title" className="m3-headline-large-emphasized">
          State layers and focus
        </h2>
        <div className="state-grid">
          <div className="state-sample rounded-m3-xl bg-surface-container-low">
            <h3 className="m3-title-medium-emphasized">Hover, focus, and press</h3>
            <button type="button" className="state-button m3-state-layer m3-focus-ring m3-label-large">
              {' '}
              Try the state layer{' '}
            </button>
          </div>
          <div className="state-sample rounded-m3-xl bg-surface-container-low">
            <h3 className="m3-title-medium-emphasized">Dragging and disabled</h3>
            <div className="state-controls">
              <button
                type="button"
                className="state-button m3-state-layer m3-focus-ring m3-label-large"
                aria-pressed={showDragging}
                data-dragging={showDragging}
                onClick={() => setShowDragging(!showDragging)}
              >
                {' '}
                Drag state{' '}
              </button>
              <button type="button" className="state-button m3-state-layer m3-label-large" disabled>
                {' '}
                Disabled{' '}
              </button>
            </div>
          </div>
          <div className="state-sample rounded-m3-xl bg-surface-container-low">
            <h3 className="m3-title-medium-emphasized">48 px touch target</h3>
            <div className="target-guide">
              <button
                type="button"
                className="target-button m3-touch-target m3-focus-ring"
                aria-label="Touch target preview"
                aria-pressed={targetSelected}
                onClick={() => setTargetSelected(!targetSelected)}
              >
                <span aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
