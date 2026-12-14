import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Component } from 'vue'
import { toast } from 'vue-sonner'
import CheckboxGroupInput from '../CheckboxGroupInput.vue'
import RadioGroupInput from '../RadioGroupInput.vue'
import SelectInput from '../SelectInput.vue'
import { defineResource, useResource, type CollectionLoadContext, type CollectionResult } from '../../..'
import { mountInput } from './harness'
import { createFrameworkQueryClient } from '../../../query/client'

function paged<T>(data: T[]) {
  return vi.fn(async () => ({ data, meta: { total: data.length, page: 1, pageSize: 10 } }))
}

afterEach(() => vi.restoreAllMocks())

describe('explicit option sources', () => {
  it('preserves boolean radio defaults and user choices without string conversion', async () => {
    const touch = vi.fn()
    const mounted = mountInput<boolean | undefined>(RadioGroupInput, {
      model: undefined,
      props: {
        data: [{ id: false, name: 'No' }, { id: true, name: 'Yes' }],
        defaultValue: false,
        'onValidation:touch': touch,
      },
    })
    await mounted.flush()
    expect(mounted.model.value).toBe(false)
    expect(touch).not.toHaveBeenCalled()
    mounted.host.querySelectorAll<HTMLElement>('[role="radio"]')[1]?.click()
    await mounted.flush()
    expect(mounted.model.value).toBe(true)
    mounted.host.querySelectorAll<HTMLElement>('[role="radio"]')[0]?.click()
    await mounted.flush()
    expect(mounted.model.value).toBe(false)
    expect(touch).toHaveBeenCalledTimes(2)
    mounted.cleanup()
  })

  it('passes standard collection context to a resource list action', async () => {
    type Option = { id: number; name: string }
    const load = vi.fn(async (
      context: CollectionLoadContext<Record<string, never>>,
    ): Promise<CollectionResult<Option>> => ({
      data: [{ id: 1, name: 'A' }],
      meta: { total: 1, totalPage: 1 },
    }))
    const searchParameters = { active: true }
    const mounted = mountInput(CheckboxGroupInput, {
      model: [],
      props: {
        source: { key: 'test-options', operation: 'list', load },
        searchParameters,
      },
    })

    await mounted.flush()

    expect(load).toHaveBeenCalledOnce()
    const context = load.mock.calls[0]?.[0]
    expect(context).toMatchObject({ query: {}, searchParameters })
    expect(context?.searchParameters).toStrictEqual(searchParameters)
    expect(context?.signal).toBeInstanceOf(AbortSignal)
    mounted.cleanup()
  })

  it('reports a failed option read while the control is disabled', async () => {
    const load = vi.fn(async () => {
      throw new Error('Options are unavailable.')
    })
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const mounted = mountInput(SelectInput, {
      model: 'selected',
      props: { load, disabled: true, searchable: false },
      queryClient: createFrameworkQueryClient({ retry: 0 }),
    })

    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce())
    await vi.waitFor(() => expect(toastError).toHaveBeenCalledOnce())

    expect(toastError).toHaveBeenCalledWith('Options are unavailable.')
    mounted.cleanup()
  })

  it('handles a failed source-change refresh without an unhandled rejection', async () => {
    const initialLoad = vi.fn(async () => [{ id: '1', name: 'Current' }])
    const replacementLoad = vi.fn(async () => {
      throw new Error('Replacement options are unavailable.')
    })
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const mounted = mountInput(RadioGroupInput, {
      model: 'selected',
      props: { load: initialLoad, namespace: 'option-source-change' },
      queryClient: createFrameworkQueryClient({ retry: 0 }),
    })
    await vi.waitFor(() => {
      expect(initialLoad).toHaveBeenCalledOnce()
      expect(mounted.host.textContent).toContain('Current')
    })

    mounted.setProps({ load: replacementLoad })
    await mounted.flush()
    await vi.waitFor(() => {
      expect(replacementLoad).toHaveBeenCalledOnce()
      expect(toastError).toHaveBeenCalledOnce()
      expect(mounted.host.textContent).toContain('Replacement options are unavailable.')
    })

    expect(toastError).toHaveBeenCalledWith('Replacement options are unavailable.')
    mounted.cleanup()
  })

  it('preserves controlled checkbox values across add, remove, and external replacement', async () => {
    const a = { id: 1, name: 'A' }
    const b = { id: 2, name: 'B' }
    const c = { id: 3, name: 'C' }
    const mounted = mountInput(CheckboxGroupInput, { model: [a, b], props: { data: [a, b, c] } })
    const inputs = mounted.host.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')

    inputs[2].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await mounted.flush()
    expect(mounted.model.value).toEqual([a, b, c])

    inputs[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await mounted.flush()
    expect(mounted.model.value).toEqual([b, c])

    mounted.model.value = [a]
    await mounted.flush()
    inputs[2].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await mounted.flush()
    expect(mounted.model.value).toEqual([a, c])
    mounted.cleanup()
  })

  it('maps new checkbox values through uniqueIDAs without changing existing fields', async () => {
    const existing = { choiceId: 1, note: 'keep' }
    const mounted = mountInput(CheckboxGroupInput, {
      model: [existing],
      props: { data: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }], uniqueIDAs: 'choiceId' },
    })
    mounted.host.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')[1]
      .dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await mounted.flush()
    expect(mounted.model.value).toEqual([existing, { name: 'B', choiceId: 2 }])
    mounted.cleanup()
  })

  it('prunes only missing static checkbox identities and keeps each selected record', async () => {
    const first = { id: 1, name: 'A', note: 'first' }
    const second = { choiceId: 2, name: 'B', note: 'second' }
    const initialSecond = { id: 2, name: 'B' }
    const mounted = mountInput(CheckboxGroupInput, {
      model: [{ choiceId: 1, name: 'A', note: 'first' }, second],
      props: { data: [first, initialSecond], uniqueIDAs: 'choiceId' },
    })

    mounted.setProps({ data: [{ id: 2, name: 'B' }, { id: 3, name: 'C' }], uniqueIDAs: 'choiceId' })
    await mounted.flush()

    expect(mounted.model.value).toEqual([second])
    expect(mounted.model.value[0]).toMatchObject({ note: 'second' })
    mounted.cleanup()
  })

  it('reconciles static Select values by transformed identity and leaves view changes alone', async () => {
    const touch = vi.fn()
    const onSelect = vi.fn()
    const mounted = mountInput(SelectInput, {
      model: 2,
      props: {
        data: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }],
        transform: { id: 'key', name: 'caption' },
        pick: 'key',
        view: 'caption',
        searchable: false,
        onSelect,
        'onValidation:touch': touch,
      },
    })

    mounted.setProps({ transform: { id: 'key', name: 'label' }, view: 'label' })
    await mounted.flush()
    expect(mounted.model.value).toBe(2)

    mounted.setProps({ data: [{ id: 2, name: 'Updated' }] })
    await mounted.flush()
    expect(mounted.model.value).toBe(2)

    mounted.setProps({ data: [{ id: 3, name: 'C' }] })
    await mounted.flush()
    expect(mounted.model.value).toBeNull()
    expect(onSelect).not.toHaveBeenCalled()
    expect(touch).not.toHaveBeenCalled()
    mounted.cleanup()
  })

  it('clears a missing static radio value without touch and still touches a user choice', async () => {
    const touch = vi.fn()
    const mounted = mountInput(RadioGroupInput, {
      model: 'north',
      props: {
        data: [{ id: 'north', name: 'North' }, { id: 'south', name: 'South' }],
        'onValidation:touch': touch,
      },
    })

    mounted.setProps({ data: [{ id: 'north', name: 'Updated North' }, { id: 'south', name: 'South' }] })
    await mounted.flush()
    expect(mounted.model.value).toBe('north')

    mounted.setProps({ data: [{ id: 'south', name: 'South' }] })
    await mounted.flush()
    expect(mounted.model.value).toBeUndefined()
    expect(touch).not.toHaveBeenCalled()

    mounted.host.querySelector<HTMLElement>('[role="radio"]')?.click()
    await mounted.flush()
    expect(mounted.model.value).toBe('south')
    expect(touch).toHaveBeenCalledOnce()
    mounted.cleanup()
  })

  it('invalidates resource-owned options and leaves other sources unchanged', async () => {
    type Option = { id: string; name: string }
    let roleOptions: Option[] = [{ id: 'selected', name: 'Admin' }]
    const rolesLoad = vi.fn(async (): Promise<CollectionResult<Option>> => ({
      data: roleOptions,
      meta: { total: roleOptions.length, totalPage: 1 },
    }))
    const teamsLoad = vi.fn(async (): Promise<CollectionResult<Option>> => ({
      data: [{ id: 'team', name: 'Operations' }],
      meta: { total: 1, totalPage: 1 },
    }))
    const standaloneLoad = paged([{ id: 'standalone', name: 'Standalone' }])
    const roles = defineResource({ key: 'roles-option-cache', identity: (record: Option) => record.id })
    const rolesSource = { key: roles.key, operation: 'list', load: rolesLoad }
    const teamsSource = { key: 'teams-option-cache', operation: 'list', load: teamsLoad }
    const queryClient = createFrameworkQueryClient({ retry: 0, staleTime: Infinity })
    const rolesInput = mountInput(SelectInput, {
      model: 'selected',
      props: { source: rolesSource, searchable: false },
      queryClient,
    })
    const teamsInput = mountInput(SelectInput, {
      model: 'team',
      props: { source: teamsSource, searchable: false },
      queryClient,
    })
    const standaloneInput = mountInput(SelectInput, {
      model: 'standalone',
      props: { load: standaloneLoad, namespace: 'standalone-options', searchable: false },
      queryClient,
    })
    const controlledInput = mountInput(SelectInput, {
      model: 'static',
      props: { data: [{ id: 'static', name: 'Static role' }], searchable: false },
      queryClient,
    })

    await vi.waitFor(() => {
      expect(rolesLoad).toHaveBeenCalledOnce()
      expect(teamsLoad).toHaveBeenCalledOnce()
      expect(standaloneLoad).toHaveBeenCalledOnce()
      expect(rolesInput.host.textContent).toContain('Admin')
      expect(teamsInput.host.textContent).toContain('Operations')
      expect(standaloneInput.host.textContent).toContain('Standalone')
    })

    roleOptions = [{ id: 'selected', name: 'Administrator' }]
    await rolesInput.app.runWithContext(() => useResource(roles)).invalidate()
    await vi.waitFor(() => expect(rolesLoad).toHaveBeenCalledTimes(2))
    await rolesInput.flush()

    expect(rolesInput.model.value).toBe('selected')
    expect(rolesInput.host.textContent).toContain('Administrator')
    expect(teamsLoad).toHaveBeenCalledOnce()
    expect(standaloneLoad).toHaveBeenCalledOnce()
    expect(teamsInput.model.value).toBe('team')
    expect(standaloneInput.model.value).toBe('standalone')
    expect(controlledInput.model.value).toBe('static')
    expect(controlledInput.host.textContent).toContain('Static role')

    rolesInput.cleanup()
    roleOptions = [{ id: 'selected', name: 'Senior administrator' }]
    await teamsInput.app.runWithContext(() => useResource(roles)).invalidate('selected')

    const remountedRolesInput = mountInput(SelectInput, {
      model: 'selected',
      props: { source: rolesSource, searchable: false },
      queryClient,
    })
    await vi.waitFor(() => expect(rolesLoad).toHaveBeenCalledTimes(3))
    await remountedRolesInput.flush()

    expect(remountedRolesInput.model.value).toBe('selected')
    expect(remountedRolesInput.host.textContent).toContain('Senior administrator')
    expect(teamsLoad).toHaveBeenCalledOnce()
    expect(standaloneLoad).toHaveBeenCalledOnce()
    teamsInput.cleanup()
    standaloneInput.cleanup()
    controlledInput.cleanup()
    remountedRolesInput.cleanup()
  })

  it.each([
    { name: 'SelectInput', component: SelectInput as Component, model: 'selected' as unknown, expected: null, index: 0 },
    { name: 'RadioGroupInput', component: RadioGroupInput as Component, model: 'selected' as unknown, expected: undefined, index: 1 },
    { name: 'CheckboxGroupInput', component: CheckboxGroupInput as Component, model: [{ id: 'selected', name: 'Selected' }] as unknown, expected: [], index: 2 },
  ])('clears remote selections when $name changes resource owner', async ({ component, model, expected, index }) => {
    const load = paged([{ id: 'selected', name: 'Selected' }])
    const mounted = mountInput(component, {
      model,
      props: {
        load,
        resource: `owner-${index}`,
        namespace: 'same-instance',
        searchParameters: { active: true },
        searchable: false,
      },
    })

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledOnce()
      expect(mounted.host.textContent).toContain('Selected')
    })
    mounted.setProps({ resource: `new-owner-${index}` })
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    await mounted.flush()

    expect(mounted.model.value).toEqual(expected)
    mounted.cleanup()
  })

  it('uses the component instance namespace when an authored namespace is removed', async () => {
    const load = paged([{ id: 'selected', name: 'Selected' }])
    const queryClient = createFrameworkQueryClient({ retry: 0, staleTime: Infinity })
    const props = { load, resource: 'shared-resource', namespace: 'shared', searchable: false }
    const first = mountInput(SelectInput, { model: 'selected', props, queryClient })
    const second = mountInput(SelectInput, { model: 'selected', props, queryClient })

    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledOnce()
      expect(first.host.textContent).toContain('Selected')
      expect(second.host.textContent).toContain('Selected')
    })

    first.setProps({ namespace: undefined })
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    await first.flush()

    expect(first.model.value).toBeNull()
    expect(second.model.value).toBe('selected')
    first.cleanup()
    second.cleanup()
  })

  it('reloads remote radio options when the loader changes', async () => {
    const oldLoad = paged([{ id: 'old', name: 'Old option' }])
    const newLoad = paged([{ id: 'new', name: 'New option' }])
    const mounted = mountInput(RadioGroupInput, {
      model: 'old',
      props: { load: oldLoad, namespace: 'radio-loader-selection' },
    })

    await vi.waitFor(() => {
      expect(oldLoad).toHaveBeenCalledOnce()
      expect(mounted.host.textContent).toContain('Old option')
    })

    mounted.setProps({ load: newLoad })
    await vi.waitFor(() => {
      expect(newLoad).toHaveBeenCalledOnce()
      expect(mounted.host.textContent).toContain('New option')
    })

    expect(mounted.model.value).toBeUndefined()
    expect(mounted.host.textContent).not.toContain('Old option')
    mounted.cleanup()
  })

  it.each([
    {
      name: 'SelectInput outside the result page',
      component: SelectInput as Component,
      data: [{ id: 'other', name: 'Other' }],
      model: 'selected' as unknown,
      props: { namespace: 'remote-selection', searchable: false },
      expectInitial: true,
      waitReload: false,
      expected: null,
    },
    {
      name: 'CheckboxGroupInput',
      component: CheckboxGroupInput as Component,
      data: [{ id: 'other', name: 'Other' }],
      model: [{ id: 'selected', name: 'Selected' }] as unknown,
      props: { namespace: 'checkbox-context-selection' },
      expectInitial: true,
      waitReload: true,
      expected: [],
    },
    {
      name: 'RadioGroupInput without refilling defaultValue',
      component: RadioGroupInput as Component,
      data: [{ id: 'default', name: 'Default' }],
      model: 'old' as unknown,
      props: { namespace: 'radio-default', defaultValue: 'default' },
      expectInitial: false,
      waitReload: false,
      expected: undefined,
    },
    {
      name: 'SelectInput without refilling defaultToFirst',
      component: SelectInput as Component,
      data: [{ id: 'first', name: 'First' }],
      model: 'old' as unknown,
      props: { namespace: 'select-default', defaultToFirst: true, searchable: false },
      expectInitial: false,
      waitReload: true,
      expected: null,
    },
  ])('clears $name on remote context invalidation', async ({ component, data, model, props, expectInitial, waitReload, expected }) => {
    const load = paged(data)
    const mounted = mountInput(component, {
      model,
      props: { ...props, load, searchParameters: { divisionId: 'north' } },
    })

    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce())
    if (expectInitial) expect(mounted.model.value).toEqual(model)

    mounted.setProps({ searchParameters: { divisionId: 'south' } })
    if (waitReload) await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    await mounted.flush()

    expect(mounted.model.value).toEqual(expected)
    mounted.cleanup()
  })

  it.each([
    {
      name: 'SelectInput whole-to-id shape and tracks remote identity transforms',
      component: SelectInput as Component,
      data: [{ id: 'selected', name: 'Selected' }],
      initialModel: { id: 'selected', name: 'Selected' } as unknown,
      nextModel: 'selected' as unknown,
      initialProps: { namespace: 'select-model-shape', pick: 'id', asWhole: true, transform: { name: 'label' }, searchable: false },
      nextProps: { asWhole: false, transform: { name: 'caption' } },
      followUp: { props: { transform: { id: 'key' } }, expected: null },
    },
    {
      name: 'SelectInput number-to-string replacement',
      component: SelectInput as Component,
      data: [{ id: 1, name: 'One' }],
      initialModel: 1 as unknown,
      nextModel: '1' as unknown,
      initialProps: { namespace: 'select-typed-model' },
      nextProps: {},
      followUp: undefined,
    },
    {
      name: 'CheckboxGroupInput object-to-id representation change',
      component: CheckboxGroupInput as Component,
      data: [{ id: 'other', name: 'Other' }],
      initialModel: [{ id: 'selected', name: 'Selected' }] as unknown,
      nextModel: ['selected'] as unknown,
      initialProps: { namespace: 'checkbox-model-shape' },
      nextProps: {},
      followUp: undefined,
    },
  ])('keeps same-update $name across remote context change', async ({ component, data, initialModel, nextModel, initialProps, nextProps, followUp }) => {
    const load = paged(data)
    const mounted = mountInput(component, {
      model: initialModel,
      props: { ...initialProps, load, searchParameters: { divisionId: 'north' } },
    })

    mounted.model.value = nextModel
    mounted.setProps({ searchParameters: { divisionId: 'south' }, ...nextProps })
    await mounted.flush()
    expect(mounted.model.value).toEqual(nextModel)

    if (followUp) {
      mounted.setProps(followUp.props)
      await mounted.flush()
      expect(mounted.model.value).toEqual(followUp.expected)
    }
    mounted.cleanup()
  })
})
