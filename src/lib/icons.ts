import {
  Bean, BookOpen, Citrus, CookingPot, Droplet, Fish, Leaf, Map, MapPin,
  Milk, Network, Sprout, UsersRound, Wheat, type LucideIcon
} from 'lucide-react'
import type { Kind } from './search'

// Keep the same visual vocabulary across the masthead, finder and food graph.
export const icons = {
  dishes: CookingPot, collections: BookOpen, regions: MapPin,
  ingredients: Sprout, communities: UsersRound, map: Map, graph: Network
} satisfies Record<Kind | 'map' | 'graph', LucideIcon>

const pantry: Record<string, LucideIcon> = {
  'moth-bean': Bean, 'white-peas': Bean, 'green-peas': Bean, 'chana-dal': Bean,
  chickpea: Bean, soybean: Bean, wheat: Wheat, rice: Wheat, sorghum: Wheat,
  'pearl-millet': Wheat, 'finger-millet': Wheat, 'bay-leaf': Leaf, 'curry-leaves': Leaf,
  'taro-leaves': Leaf, coriander: Leaf, fish: Fish, 'bombay-duck': Fish, water: Droplet,
  oil: Droplet, lemon: Citrus, orange: Citrus, milk: Milk
}

export function entryIcon(path: string) {
  const [kind, id] = path.split('/')
  return kind === 'ingredients' ? pantry[id] ?? icons.ingredients : icons[kind as Kind]
}
