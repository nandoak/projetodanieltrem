import DebugConsole from "@/components/DebugConsole"
import Head from "next/head"

export default function Debug() {
  return (
    <>
      <Head>
        <title>Rahoot Debug Console</title>
      </Head>
      <div className="min-h-screen bg-gray-900">
        <DebugConsole />
      </div>
    </>
  )
}