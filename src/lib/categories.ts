import type { categories } from './schema'

export const menu = {
  breakfast:['Breakfast','न्याहारी'], snack:['Snacks','खाऊ'], main:['Mains','मुख्य पदार्थ'],
  bread:['Breads','पोळी-भाकरी'], side:['Sides','तोंडीलावणी'], sweet:['Sweets','गोड पदार्थ'], drink:['Drinks','पेये']
} satisfies Record<typeof categories[number], [string, string]>
