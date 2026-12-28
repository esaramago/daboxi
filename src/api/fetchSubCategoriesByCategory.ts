'use server'

import { getPocketBase, formatRecord } from '@/lib/pocketbase'
import type { SubCategories } from '@/types/pocketbase'
import { requireAuth } from '@/lib/pocketbaseServer'

export default async function fetchSubCategoriesByCategory(
  categoryId: string,
  options?: { onlyEnabled?: boolean }
) {
  await requireAuth()

  try {
    const pb = await getPocketBase()
    const filter = options?.onlyEnabled
      ? pb.filter('category.code = {:categoryId} && enabled = true', { categoryId: categoryId || '' })
      : pb.filter('category.code = {:categoryId}', { categoryId: categoryId || '' })

    const records = await pb.collection('subcategories').getFullList({
      expand: 'category.type',
      filter,
    })

    return {
      error: false,
      data: records.map(r => formatRecord<SubCategories>(r)).sort((a, b) => a.description.localeCompare(b.description, 'pt')),
    }
  } catch (error: any) {
    return {
      error: error.message || error,
      data: null,
    }
  }
}