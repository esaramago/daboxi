'use client'

import { useState, useEffect, Fragment, Suspense } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Header from '@/components/Header'
import Resume from '@/components/Resume/Resume'
import Loading from '@/components/Loading'
import CategoryResume from '@/components/CategoryResume'
import fetchTransactionsByMonth from '@/api/fetchTransactionsByMonth'
import fetchCategories from '@/api/fetchCategories'
import fetchSubCategories from '@/api/fetchSubCategories'
import type { Transactions, Categories, SubCategories } from '@/types/pocketbase'
import dynamic from 'next/dynamic'
import exportStats from '@/utils/exportStats'
import Papa from 'papaparse'
const WaButton = dynamic(() => import('@awesome.me/webawesome/dist/react/button/index.js'), {ssr: false})
const WaInput = dynamic(() => import('@awesome.me/webawesome/dist/react/input/index.js'), {ssr: false})
const WaFormatDate = dynamic(() => import('@awesome.me/webawesome/dist/react/format-date/index.js'), {ssr: false})
const WaCard = dynamic(() => import('@awesome.me/webawesome/dist/react/card/index.js'), {ssr: false})

function StatsContent() {

  const [loading, setLoading] = useState(true)

  //#region Month
  const [month, setMonth] = useState('')
  const [date, setDate] = useState<Date>()

  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const now = new Date
  const currentMonth = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`

  useEffect(() => {
    const urlMonth = searchParams.get('month') // yyyy-mm

    if (urlMonth) {
      setMonth(urlMonth)

      const dateArray = urlMonth.split('-')
      const year = dateArray.at(0)
      const month = dateArray.at(-1)
      const _date = new Date(Number(year), Number(month) - 1, 2)
      setDate(_date)
    } else {
      const now = new Date
      setMonth(getMonth(now))
      setDate(now)
    }
  }, [searchParams])

  const getMonth = (date: Date) => {
    if (!date) return ''

    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')

    return `${year}-${month}`
  }

  const handleDateChange = async (event) => {
    const dateStr = event.currentTarget.value
    const _date = new Date(dateStr)

    const month = getMonth(_date)
    router.push(`${pathname}?month=${month}`)

  }
  //#endregion Month

  //#region Categories
  const [categories, setCategories] = useState<Categories[]>()
  useEffect(() => {
    const getCategories = async () => {
      const { data, error } = await fetchCategories()
      if (error) {
        console.error(error)
        return null
      }

      const categoriesToFilter = ['undefined', 'refund']
      const categoriesFiltered: Categories[] = data.filter((category: Categories) => !categoriesToFilter.includes(category.code))
      setCategories(categoriesFiltered)
    }

    getCategories()
  }, [])
  //#endregion Categories

  //#region SubCategories
  const [subCategories, setSubCategories] = useState<SubCategories[]>()
  useEffect(() => {
    const getSubCategories = async () => {
      const { data, error } = await fetchSubCategories()
      if (error) {
        console.error(error)
        return null
      }
      setSubCategories(data)
    }

    getSubCategories()
  }, [])
  //#endregion SubCategories

  //#region Trasactions
  const [transactions, setTransactions] = useState<Transactions[]>()

  const getTransactionsByCategory = (categoryId: Categories['code']) => {
    const transactionByCategory = transactions.filter((trans: Transactions) => trans.subCategory?.category?.code === categoryId)
    return transactionByCategory
  }

  const getTransactions = async (monthOrDate?: Date | string) => {
    const { data, error } = await fetchTransactionsByMonth(monthOrDate)
    if (error) {
      console.error(error)
      return null
    }
    return data
  }

  useEffect(() => {

    const getData = async () => {

      if (!month && !date) return null

      setLoading(true)

      const transactions = await getTransactions(month || date)
      setTransactions(transactions)

      setLoading(false)
    }

    getData()
  }, [date, month])
  //#endregion Transactions

  //#region Export
  const handleExport = async () => {
    const exported = await exportStats()

    if (!exported.status) {
      alert(exported.message || 'Não foi possível exportar')
    }
  }

  const handleExportCategoriesCSV = () => {
    if (!transactions || !categories || !subCategories) return

    const headers = ['Tipo', 'Categoria', 'Sub-categoria', 'Total']
    const categoryIds = categories.map((category: Categories) => category.code)
    const data = subCategories
      .filter((subCategory: SubCategories) => categoryIds.includes(subCategory.category?.code))
      .sort((a, b) => categoryIds.indexOf(a.category.code) - categoryIds.indexOf(b.category.code) || a.description.localeCompare(b.description))
      .map((subCategory: SubCategories) => {
        const total = transactions
          .filter((trans: Transactions) => trans.subCategory?.id === subCategory.id)
          .reduce((acc, obj) => acc + (obj.netValue !== null ? obj.netValue : obj.value), 0)
        return [subCategory.category.type.description, subCategory.category.description, subCategory.description, total.toFixed(2)]
      })

    const csv = Papa.unparse({ fields: headers, data })
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `categorias-${month}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }
  //#endregion Export

  //#region HTML

  return (
    <>
      <Header route="/">Estatísticas de <WaFormatDate date={date || new Date} month="long"></WaFormatDate></Header>
      <main className="l-container l-stack u-padding-block">

        <WaInput
          name="date"
          label="Mês"
          type={'month' as 'date'}
          max={currentMonth}
          onInput={handleDateChange}
          value={month}
          className="is-hidden-print"
        />
        {
          loading ? <Loading /> :
          <>
            <WaCard>
              <Resume date={date} transactions={transactions} />
            </WaCard>

            <section className="l-stack">
              <div className="l-row">
                <h2 className="l-row__fill">Gastos por categoria<span className="is-hidden-print"> (<WaFormatDate date={date || new Date} month="long" />)</span></h2>
                <div>
                  <WaButton variant="neutral" appearance="outlined" className="is-hidden-print" onClick={handleExportCategoriesCSV}>Exportar CSV</WaButton>
                </div>
              </div>
              {
                transactions && categories && categories.map((category: Categories) => (
                  <Fragment key={category.code}>
                    <CategoryResume
                      category={category}
                      transactions={getTransactionsByCategory(category.code)}
                    />
                  </Fragment>
                ))
              }
            </section>
          </>
        }
      </main>
    </>
  )
}

export default function Stats() {
  return (
    <Suspense fallback={<Loading />}>
      <StatsContent />
    </Suspense>
  )
}