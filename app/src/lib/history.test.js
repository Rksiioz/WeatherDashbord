import { describe, expect, it } from 'vitest'
import { MAX_RECENT, addRecent, loadRecent, saveRecent } from './history.js'
import { loadUnit, saveUnit } from './settings.js'

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value)
    },
  }
}

const city = (id, name = `Місто ${id}`) => ({ id, name, latitude: id, longitude: id })

describe('recent cities', () => {
  it('puts the newest city first, removes duplicates and keeps at most 5', () => {
    let list = []
    for (const id of [1, 2, 3, 4, 5, 6]) list = addRecent(list, city(id))
    expect(list.map((c) => c.id)).toEqual([6, 5, 4, 3, 2])

    list = addRecent(list, city(3))
    expect(list.map((c) => c.id)).toEqual([3, 6, 5, 4, 2])
    expect(list).toHaveLength(MAX_RECENT)
  })

  it('survives broken or foreign data in localStorage', () => {
    expect(loadRecent(memoryStorage())).toEqual([])
    expect(loadRecent(memoryStorage({ 'weather.recentCities': '{not json' }))).toEqual([])
    expect(loadRecent(memoryStorage({ 'weather.recentCities': '{"a":1}' }))).toEqual([])

    const mixed = JSON.stringify([city(1), null, { name: 'Без координат' }, 'text', city(2)])
    expect(loadRecent(memoryStorage({ 'weather.recentCities': mixed })).map((c) => c.id)).toEqual([1, 2])
  })

  it('reads back what it saved', () => {
    const storage = memoryStorage()
    const list = [city(1, 'Львів'), city(2, 'Київ')]
    saveRecent(list, storage)
    expect(loadRecent(storage)).toEqual(list)
  })
})

describe('unit setting', () => {
  it('defaults to Celsius and ignores unknown values', () => {
    expect(loadUnit(memoryStorage())).toBe('C')
    expect(loadUnit(memoryStorage({ 'weather.unit': 'K' }))).toBe('C')

    const storage = memoryStorage()
    saveUnit('F', storage)
    expect(loadUnit(storage)).toBe('F')
  })
})
