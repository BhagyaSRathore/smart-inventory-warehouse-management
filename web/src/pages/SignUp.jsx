import { SignUp } from '@clerk/react';
import { PackageCheck, ShieldCheck } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const clerkAppearance = {
  variables: {
    colorPrimary: '#2563eb',
    colorText: '#172554',
    colorTextSecondary: '#64748b',
    colorBackground: '#ffffff',
    colorInputBackground: '#f3f7fc',
    colorInputText: '#172554',
    borderRadius: '12px',
    fontFamily: 'Plus Jakarta Sans, Inter, system-ui, sans-serif',
  },
  elements: {
    rootBox: { width: '100%', maxWidth: '420px' },
    card: {
      boxShadow: '0 20px 50px rgba(23, 37, 84, 0.10)',
      border: '1px solid #e2eaf4',
      borderRadius: '20px',
    },
    formButtonPrimary: {
      background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
      boxShadow: '0 10px 18px rgba(37, 99, 235, 0.25)',
      textTransform: 'none',
      fontWeight: 600,
    },
    footerActionLink: {
      color: '#2563eb',
      fontWeight: 600,
    },
  },
};

export default function SignUpPage() {
  const { isAuthenticated, isClerkEnabled } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 50%, #ecfeff 100%)',
      }}
    >
      <div
        style={{
          padding: '48px clamp(24px, 5vw, 64px)',
          background: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 55%, #1d4ed8 100%)',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '40px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '48px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.14)',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <PackageCheck size={26} />
            </div>
            <div>
              <div
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#c7d2fe',
                  fontWeight: 600,
                }}
              >
                Warehouse OS
              </div>
              <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 700, letterSpacing: '-0.02em' }}>
                SmartInventory
              </h1>
            </div>
          </div>

          <h2
            style={{
              margin: '0 0 16px',
              fontSize: 'clamp(28px, 3.2vw, 40px)',
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: '-0.03em',
            }}
          >
            Create Your Operations Account
          </h2>
          <p style={{ margin: 0, fontSize: '16px', lineHeight: 1.65, color: '#cbd5e1', maxWidth: '460px' }}>
            Get instant access to inventory tracking, warehouse management, orders, and the AI Inventory
            Assistant powered by Clerk.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#cbd5e1' }}>
          <ShieldCheck size={16} color="#a5b4fc" />
          <span>Secured by Clerk Authentication</span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 24px',
        }}
      >
        {isClerkEnabled ? (
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/login"
            fallbackRedirectUrl="/dashboard"
            appearance={clerkAppearance}
          />
        ) : (
          <div
            style={{
              width: '100%',
              maxWidth: '440px',
              background: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: '20px',
              padding: '32px',
              boxShadow: '0 20px 55px rgba(17, 24, 39, 0.08)',
            }}
          >
            <h2 style={{ margin: '0 0 10px', fontSize: '22px', color: '#111827' }}>Clerk Setup Required</h2>
            <p style={{ margin: 0, fontSize: '14px', color: '#4b5563', lineHeight: 1.6 }}>
              Set <code>VITE_CLERK_PUBLISHABLE_KEY</code> in <code>web/.env</code> and restart the dev server to
              enable account registration.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
