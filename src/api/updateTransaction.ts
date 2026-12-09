'use server'

import { getPocketBase, formatRecord } from '@/lib/pocketbase'
import { requireAuth } from '@/lib/pocketbaseServer'

import {
  sanitizeTransactionUpdate,
  type AllowedTransactionUpdates,
} from '@/utils/sanitizeTransaction'
import { checkTransactionSign } from '@/utils/checkTransactionSign'

export type { AllowedTransactionUpdates }

export default async function updateTransaction(
  id: string,
  data: AllowedTransactionUpdates | Record<string, any>
) {
  await requireAuth()

  if (!id || typeof id !== 'string' || !id.trim()) {
    return {
      error: 'ID de transação inválido',
      data: null,
    }
  }

  const cleanData = sanitizeTransactionUpdate(data)

  if (Object.keys(cleanData).length === 0) {
    return {
      error: 'Nenhum campo válido para atualização',
      data: null,
    }
  }

  try {
    const pb = await getPocketBase()

    if (cleanData.value !== undefined || cleanData.subCategory !== undefined) {
      const current = await pb.collection('transactions').getOne(id.trim())
      const subCategoryId = 'subCategory' in cleanData ? cleanData.subCategory : current.subCategory
      const value = cleanData.value ?? current.value
      const signError = subCategoryId && typeof value === 'number'
        ? await checkTransactionSign(pb, subCategoryId, value)
        : null
      if (signError) return { error: signError, data: null }
    }

    const updated = await pb.collection('transactions').update(id.trim(), cleanData)
    return {
      error: null,
      data: formatRecord(updated)
    }
  } catch (error: any) {
    console.error('[updateTransaction] Error updating transaction:', error)
    return {
      error: error.message || error,
      data: null
    }
  }
}