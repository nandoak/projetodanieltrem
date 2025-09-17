import { useSocketContext } from "@/context/socket"
import { usePlayerContext } from "@/context/player"
import { useEffect, useState } from "react"
import { WEBSOCKET_PUBLIC_URL } from "../../config.mjs"

export default function DebugConsole() {
  const { socket } = useSocketContext()
  const { player } = usePlayerContext()
  const [logs, setLogs] = useState([])
  const [connectionStatus, setConnectionStatus] = useState("disconnected")
  const [networkInfo, setNetworkInfo] = useState({})
  const [isMinimized, setIsMinimized] = useState(false)

  const addLog = (type, message, data = null) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [...prev.slice(-49), { 
      id: Date.now(), 
      timestamp, 
      type, 
      message, 
      data: data ? JSON.stringify(data, null, 2) : null 
    }])
  }

  const testConnection = async () => {
    addLog("info", "🔄 Testando conectividade...")
    
    // Test HTTP connection
    try {
      const response = await fetch(window.location.origin, { 
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache'
      })
      addLog("success", "✅ HTTP connection OK")
    } catch (error) {
      addLog("error", "❌ HTTP connection failed", error.message)
    }

    // Test WebSocket URL
    try {
      const wsUrl = WEBSOCKET_PUBLIC_URL
      addLog("info", `🔗 WebSocket URL: ${wsUrl}`)
      
      const testSocket = new WebSocket(wsUrl.replace('http', 'ws'))
      
      testSocket.onopen = () => {
        addLog("success", "✅ WebSocket test connection opened")
        testSocket.close()
      }
      
      testSocket.onerror = (error) => {
        addLog("error", "❌ WebSocket test connection failed", error)
      }
      
      testSocket.onclose = (event) => {
        addLog("info", `🔌 WebSocket test closed: ${event.code} - ${event.reason}`)
      }
    } catch (error) {
      addLog("error", "❌ WebSocket test failed", error.message)
    }
  }

  const getNetworkInfo = () => {
    const info = {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
      url: window.location.href,
      origin: window.location.origin,
      protocol: window.location.protocol,
      host: window.location.host,
      websocketUrl: WEBSOCKET_PUBLIC_URL,
      timestamp: new Date().toISOString()
    }

    // Try to get connection info if available
    if (navigator.connection) {
      info.connection = {
        effectiveType: navigator.connection.effectiveType,
        downlink: navigator.connection.downlink,
        rtt: navigator.connection.rtt,
        saveData: navigator.connection.saveData
      }
    }

    setNetworkInfo(info)
    addLog("info", "📊 Network info updated", info)
  }

  const clearLogs = () => {
    setLogs([])
    addLog("info", "🧹 Logs cleared")
  }

  const exportLogs = () => {
    const exportData = {
      logs,
      networkInfo,
      connectionStatus,
      player,
      timestamp: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json' 
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rahoot-debug-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    
    addLog("success", "📁 Debug data exported")
  }

  useEffect(() => {
    getNetworkInfo()
    addLog("info", "🚀 Debug Console initialized")

    // Monitor socket connection
    const updateConnectionStatus = () => {
      if (socket.connected) {
        setConnectionStatus("connected")
        addLog("success", "🟢 Socket connected", { id: socket.id })
      } else {
        setConnectionStatus("disconnected")
        addLog("error", "🔴 Socket disconnected")
      }
    }

    updateConnectionStatus()

    socket.on("connect", () => {
      setConnectionStatus("connected")
      addLog("success", "🟢 Socket connected", { id: socket.id })
    })

    socket.on("disconnect", (reason) => {
      setConnectionStatus("disconnected")
      addLog("error", "🔴 Socket disconnected", { reason })
    })

    socket.on("connect_error", (error) => {
      setConnectionStatus("error")
      addLog("error", "❌ Socket connection error", error.message)
    })

    // Monitor all socket events
    const originalEmit = socket.emit
    socket.emit = function(...args) {
      addLog("info", `📤 Emit: ${args[0]}`, args[1])
      return originalEmit.apply(this, args)
    }

    // Monitor game events
    const gameEvents = [
      "game:status", "game:errorMessage", "game:successJoin", 
      "game:successRoom", "game:kick", "game:reset", "game:updateQuestion",
      "manager:inviteCode", "manager:newPlayer", "manager:removePlayer"
    ]

    gameEvents.forEach(event => {
      socket.on(event, (data) => {
        addLog("info", `📥 Received: ${event}`, data)
      })
    })

    return () => {
      socket.off("connect")
      socket.off("disconnect")
      socket.off("connect_error")
      gameEvents.forEach(event => socket.off(event))
    }
  }, [socket])

  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsMinimized(false)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
        >
          🐛 Debug ({logs.length})
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-4 z-50 bg-black/95 text-white rounded-lg shadow-2xl flex flex-col max-h-[90vh]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold">🐛 Rahoot Debug Console</h2>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            connectionStatus === 'connected' ? 'bg-green-600' : 
            connectionStatus === 'error' ? 'bg-red-600' : 'bg-yellow-600'
          }`}>
            {connectionStatus === 'connected' ? '🟢 Connected' : 
             connectionStatus === 'error' ? '🔴 Error' : '🟡 Disconnected'}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={testConnection}
            className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm transition-colors"
          >
            🔄 Test
          </button>
          <button
            onClick={getNetworkInfo}
            className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm transition-colors"
          >
            📊 Info
          </button>
          <button
            onClick={clearLogs}
            className="bg-yellow-600 hover:bg-yellow-700 px-3 py-1 rounded text-sm transition-colors"
          >
            🧹 Clear
          </button>
          <button
            onClick={exportLogs}
            className="bg-purple-600 hover:bg-purple-700 px-3 py-1 rounded text-sm transition-colors"
          >
            📁 Export
          </button>
          <button
            onClick={() => setIsMinimized(true)}
            className="bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded text-sm transition-colors"
          >
            ➖
          </button>
        </div>
      </div>

      {/* Network Info */}
      <div className="p-4 border-b border-gray-700 bg-gray-900/50">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div><strong>URL:</strong> {networkInfo.url}</div>
          <div><strong>WebSocket:</strong> {networkInfo.websocketUrl}</div>
          <div><strong>Online:</strong> {networkInfo.onLine ? '✅' : '❌'}</div>
          <div><strong>Platform:</strong> {networkInfo.platform}</div>
          {networkInfo.connection && (
            <>
              <div><strong>Connection:</strong> {networkInfo.connection.effectiveType}</div>
              <div><strong>Downlink:</strong> {networkInfo.connection.downlink} Mbps</div>
              <div><strong>RTT:</strong> {networkInfo.connection.rtt} ms</div>
              <div><strong>Save Data:</strong> {networkInfo.connection.saveData ? '✅' : '❌'}</div>
            </>
          )}
        </div>
      </div>

      {/* Logs */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-2">
          {logs.map(log => (
            <div key={log.id} className={`p-2 rounded text-sm border-l-4 ${
              log.type === 'error' ? 'bg-red-900/30 border-red-500' :
              log.type === 'success' ? 'bg-green-900/30 border-green-500' :
              'bg-blue-900/30 border-blue-500'
            }`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="font-mono text-xs text-gray-400">{log.timestamp}</div>
                  <div className="font-medium">{log.message}</div>
                  {log.data && (
                    <pre className="mt-1 text-xs bg-black/30 p-2 rounded overflow-auto max-h-32">
                      {log.data}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          ))}
          {logs.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              No logs yet. Click "Test" to start diagnostics.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}