import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { LogIn, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [form, setForm]       = useState({ email: 'admin@shop.com', password: 'Admin@123' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [error, setError]     = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      await login(form.email, form.password)
      toast.success('Mirëse erdhët!')
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Email ose fjalëkalim i gabuar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <h1>🛒 <span>Shop</span>Manager</h1>
          <p>Sistema e Menaxhimit të Dyqanit</p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email <span className="required">*</span></label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="admin@shop.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Fjalëkalimi <span className="required">*</span></label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                required
                style={{ paddingRight: 40 }}
              />
              <button type="button" onClick={() => setShowPass(v => !v)}
                style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--gray-400)', cursor:'pointer' }}>
                {showPass ? <EyeOff size={16}/> : <Eye size={16}/>}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}
            style={{ width:'100%', justifyContent:'center', padding:'11px', marginTop:8, fontSize:14 }}>
            <LogIn size={16}/>
            {loading ? 'Duke u kyçur...' : 'Kyçu'}
          </button>
        </form>

        <div style={{ marginTop:24, padding:'16px', background:'var(--gray-50)', borderRadius:8, fontSize:12, color:'var(--gray-500)' }}>
          <strong>Demo kredenciale:</strong><br/>
          Admin: admin@shop.com / Admin@123<br/>
          Staf: staff@shop.com / Admin@123
        </div>
      </div>
    </div>
  )
}
