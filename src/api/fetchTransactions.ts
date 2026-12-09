'use server'

import { getPocketBase, formatRecord } from '@/lib/pocketbase'
import { requireAuth } from '@/lib/pocketbaseServer'
import type { Transactions } from '@/types/pocketbase'

export interface FetchTransactionsOptions {
  category?: string
  subCategory?: string
  search?: string
  size?: number
  page?: number
  all?: boolean
}

export default async function fetchTransactions(options: FetchTransactionsOptions = {}) {
  await requireAuth()

  try {
    const pb = await getPocketBase()

    const size = options.all ? 500 : options.size || 50
    const page = options.page || 1
    const filterClauses: string[] = []
    const filterParams: Record<string, string> = {}

    if (options.subCategory && options.subCategory.trim()) {
      filterParams.subCategory = options.subCategory.trim()
      filterClauses.push('subCategory.code = {:subCategory}')
    } else if (options.category && options.category.trim()) {
      filterParams.category = options.category.trim()
      filterClauses.push('subCategory.category.code = {:category}')
    }

    if (options.search && options.search.trim()) {
      filterParams.search = options.search.trim()
      filterClauses.push('(description ~ {:search} || niceDescription ~ {:search} || notes ~ {:search})')
    }

    const filter = filterClauses.length > 0 ? pb.filter(filterClauses.join(' && '), filterParams) : undefined

    const query = {
      sort: '-date,-id',
      expand: 'subCategory.category.type',
      ...(filter ? { filter } : {}),
    }

    if (options.all) {
      const items = []
      let currentPage = 1
      let totalPages = 1
      do {
        const records = await pb.collection('transactions').getList(currentPage, size, query)
        items.push(...records.items)
        totalPages = records.totalPages
        currentPage++
      } while (currentPage <= totalPages)

      return {
        error: false,
        data: items.map(r => formatRecord<Transactions>(r)),
        totalItems: items.length,
        totalPages: 1,
        page: 1,
        perPage: items.length,
      }
    }

    const records = await pb.collection('transactions').getList(page, size, query)

    return {
      error: false,
      data: records.items.map(r => formatRecord<Transactions>(r)),
      totalItems: records.totalItems,
      totalPages: records.totalPages,
      page: records.page,
      perPage: records.perPage,
    }
  } catch (error: any) {
    console.error('[fetchTransactions] Error:', error)
    return {
      error: error.message || error,
      data: null,
      totalItems: 0,
      totalPages: 0,
      page: 1,
      perPage: 0,
    }
  }
}