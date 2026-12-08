import { pokemonDex } from './pokedex'
import { formSprites, shinyFemale } from './formSprites'

const API_URL = 'https://pokeapi.co/api/v2'
const cache = new Map()
const norm = value => String(value ?? '').trim().toLowerCase()
const speciesId = node => Number(node.species.url.split('/').filter(Boolean).pop())

// Explicit rules for species whose form changes the evolution path.
// Each pair contains the destination Pokédex number and form.
const rules = {
  19: { Alolan: [[20, 'Alolan']], '': [[20, '']] },
  25: { '': [[26, ''], [26, 'Alolan']] },
  27: { Alolan: [[28, 'Alolan']], '': [[28, '']] },
  37: { Alolan: [[38, 'Alolan']], '': [[38, '']] },
  50: { Alolan: [[51, 'Alolan']], '': [[51, '']] },
  52: { Alolan: [[53, 'Alolan']], Galarian: [[863, '']], '': [[53, '']] },
  58: { Hisuian: [[59, 'Hisuian']], '': [[59, '']] },
  74: { Alolan: [[75, 'Alolan']], '': [[75, '']] },
  75: { Alolan: [[76, 'Alolan']], '': [[76, '']] },
  77: { Galarian: [[78, 'Galarian']], '': [[78, '']] },
  79: { Galarian: [[80, 'Galarian'], [199, 'Galarian']], '': [[80, ''], [199, '']] },
  83: { Galarian: [[865, '']], '': [] },
  88: { Alolan: [[89, 'Alolan']], '': [[89, '']] },
  100: { Hisuian: [[101, 'Hisuian']], '': [[101, '']] },
  102: { '': [[103, ''], [103, 'Alolan']] },
  104: { '': [[105, ''], [105, 'Alolan']] },
  109: { '': [[110, ''], [110, 'Galarian']] },
  122: { Galarian: [[866, '']], '': [] },
  194: { Paldean: [[980, '']], '': [[195, '']] },
  211: { Hisuian: [[904, '']], '': [] },
  215: { Hisuian: [[903, '']], '': [[461, '']] },
  222: { Galarian: [[864, '']], '': [] },
  263: { Galarian: [[264, 'Galarian']], '': [[264, '']] },
  264: { Galarian: [[862, '']], '': [] },
  439: { '': [[122, ''], [122, 'Galarian']] },
  550: { 'White-Striped': [[902, '']], 'Red-Striped': [], 'Blue-Striped': [] },
  554: { Galarian: [[555, 'Galarian']], '': [[555, '']] },
  562: { Galarian: [[867, '']], '': [[563, '']] },
  570: { Hisuian: [[571, 'Hisuian']], '': [[571, '']] },
  627: { '': [[628, ''], [628, 'Hisuian']] },
  704: { '': [[705, ''], [705, 'Hisuian']] },
  705: { Hisuian: [[706, 'Hisuian']], '': [[706, '']] },
  712: { '': [[713, ''], [713, 'Hisuian']] },
  722: { '': [[723, '']] },
  723: { '': [[724, ''], [724, 'Hisuian']] },
  156: { '': [[157, ''], [157, 'Hisuian']] },
  502: { '': [[503, ''], [503, 'Hisuian']] },
  670: { 'Eternal Flower': [] },
  1012: { 'Counterfeit Form': [[1013, 'Unremarkable Form']], 'Artisan Form': [[1013, 'Masterpiece Form']] },
}

const inheritedForms = new Set([412, 422, 585, 669, 670, 710, 854])
const selectableForms = new Set([666, 745, 869, 892, 925, 982])
const ampedNatures = new Set(['hardy', 'brave', 'adamant', 'naughty', 'docile', 'impish', 'lax', 'hasty', 'jolly', 'naive', 'rash', 'sassy', 'quirky'])

function option(id, form, gender) {
  const entries = pokemonDex.filter(e => Number(e.dexNumber) === id && norm(e.form) === norm(form))
  if (!entries.length) return null
  const entry = entries[0]
  const name = entry.name
  const actualForm = entry.form ?? ''
  const sprite = formSprites[`${name}|${actualForm}|${gender}`] ||
    formSprites[`${name}|${actualForm}`] ||
    (!actualForm && gender === 'Female' && entries.some(e => e.gender === 'Female')
      ? shinyFemale(id) : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${id}.png`)
  return { dexNumber: id, pokemon: name, form: actualForm, sprite, key: `${id}|${actualForm}` }
}

async function getChain(id) {
  if (!cache.has(id)) {
    const request = (async () => {
      const response = await fetch(`${API_URL}/pokemon-species/${id}/`)
      if (!response.ok) throw new Error('Could not load Pokémon species')
      const species = await response.json()
      if (!species.evolution_chain?.url) return null
      const chain = await fetch(species.evolution_chain.url)
      if (!chain.ok) throw new Error('Could not load evolution chain')
      return (await chain.json()).chain
    })()
    cache.set(id, request)
    request.catch(() => cache.delete(id))
  }
  return cache.get(id)
}

function findNode(node, id) {
  if (!node) return null
  if (speciesId(node) === id) return node
  for (const child of node.evolves_to ?? []) {
    const found = findNode(child, id)
    if (found) return found
  }
  return null
}

export async function getEvolutions(pokemon, gender = '', form = '', nature = '') {
  const source = pokemonDex.find(e => norm(e.name) === norm(pokemon))
  if (!source) return []
  const id = Number(source.dexNumber)
  const sourceForm = pokemonDex.find(e => Number(e.dexNumber) === id && norm(e.form) === norm(form))?.form ?? form ?? ''
  const makeOptions = pairs => [...new Map(pairs.map(([target, targetForm]) => option(target, targetForm, gender)).filter(Boolean).map(o => [o.key, o])).values()]
  if (rules[id] && Object.hasOwn(rules[id], sourceForm)) return makeOptions(rules[id][sourceForm])
  if (id === 25) return [] // Cap Pikachu cannot evolve.
  const node = findNode(await getChain(id), id)
  const genderId = gender === 'Female' ? 1 : gender === 'Male' ? 2 : gender === 'Genderless' ? 3 : null
  const pairs = []
  for (const child of node?.evolves_to ?? []) {
    const details = child.evolution_details ?? []
    if (details.length && !details.some(d => d.gender == null || genderId == null || d.gender === genderId)) continue
    const target = speciesId(child)
    // Shedinja is an additional Pokémon, not a replacement for Nincada.
    if (id === 290 && target === 292) continue
    const forms = [...new Set(pokemonDex.filter(e => Number(e.dexNumber) === target).map(e => e.form ?? ''))]
    if (inheritedForms.has(id) && forms.includes(sourceForm)) pairs.push([target, sourceForm])
    else if (target === 849 && nature) pairs.push([target, ampedNatures.has(norm(nature)) ? 'Amped Form' : 'Low Key Form'])
    else if (selectableForms.has(target)) {
      for (const f of forms) if (f !== 'Poké Ball Pattern') pairs.push([target, f])
    } else if (forms.includes('')) pairs.push([target, ''])
    else for (const f of forms) pairs.push([target, f])
  }
  return makeOptions(pairs)
}
