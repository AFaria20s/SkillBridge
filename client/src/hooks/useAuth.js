import { useContext } from 'react'
import AuthContext from '../context/AuthContext.js'

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth tem de ser usado dentro de um AuthProvider')
  }

  return context
}

export default useAuth
