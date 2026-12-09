import type PocketBase from 'pocketbase'

export async function checkTransactionSign(pb: PocketBase, subCategoryId: string, value: number): Promise<string | null> {
  const subCategory = await pb.collection('subcategories').getOne(subCategoryId, { expand: 'category.type' })
  const typeCode = subCategory.expand?.category?.expand?.type?.code

  if (typeCode === 'expense' && value > 0) return 'Despesas devem ter valor negativo'
  if ((typeCode === 'income' || typeCode === 'refund') && value < 0) return 'Receitas e reembolsos devem ter valor positivo'

  return null
}
