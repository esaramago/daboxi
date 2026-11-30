'use client'

import dynamic from 'next/dynamic'

const CreateTransactionTabs = dynamic(() => import('./CreateTransactionTabs'), { ssr: false })

export default CreateTransactionTabs
