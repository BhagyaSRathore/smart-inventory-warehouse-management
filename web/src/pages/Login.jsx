import { SignIn } from '@clerk/react';
import { BarChart3, Boxes, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Boxes,
    title: 'Real-Time Stock Visibility',
    text: 'Track inventory across warehouses, racks, and SKUs with instant low-stock alerts.',
  },
  {
    icon: BarChart3,
    title: 'Demand & Restock Intelligence',
    text: 'Forecast upcoming demand and prioritize replenishment before stockouts happen.',
  },
  {
    icon: Sparkles,
    title: 'AI Warehouse Assistant',
    text: 'Ask natural-language questions about stock levels, orders, and risk trends.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Clerk Security',
    text: 'Passwordless, social SSO, and multi-factor authentication powered by Clerk.',
  },
];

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

export default function Login() {
  const location = useLocation();
  const { isAuthenticated, isClerkEnabled } = useAuth();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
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
      {/* Left Brand / Feature Showcase */}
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
              fontSize: 'clamp(28px, 3.2vw, 42px)',
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: '-0.03em',
            }}
          >
            Smarter Inventory &amp; Warehouse Operations
          </h2>
          <p style={{ margin: '0 0 36px', fontSize: '16px', lineHeight: 1.65, color: '#cbd5e1', maxWidth: '480px' }}>
            Sign in seamlessly with Clerk to manage products, stock movements, orders, and AI-powered restock
            insights from one unified command center.
          </p>

          <div style={{ display: 'grid', gap: '18px', maxWidth: '480px' }}>
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} color="#a5b4fc" />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '2px' }}>{title}</div>
                  <div style={{ fontSize: '13.5px', color: '#cbd5e1', lineHeight: 1.5 }}>{text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '13px', color: '#94a3b8' }}>
          Secured by Clerk Authentication • Smart Inventory &amp; Warehouse Management
        </div>
      </div>

      {/* Right Clerk Sign-In Panel */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 24px',
        }}
      >
        {isClerkEnabled ? (
          <SignIn
            routing="path"
            path="/login"
            signUpUrl="/sign-up"
            fallbackRedirectUrl={redirectTo}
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
            <p style={{ margin: '0 0 18px', fontSize: '14px', color: '#4b5563', lineHeight: 1.6 }}>
              Add your Clerk keys to enable sign-in and sign-up:
            </p>
            <pre
              style={{
                background: '#0f172a',
                color: '#e2e8f0',
                padding: '14px 16px',
                borderRadius: '12px',
                fontSize: '12.5px',
                overflowX: 'auto',
                margin: '0 0 18px',
              }}
            >
{`# web/.env (and Vercel)
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...

# backend/.env (and Render)
CLERK_SECRET_KEY=sk_test_...`}
            </pre>
            <p style={{ margin: 0, fontSize: '13px', color: '#6b7280', lineHeight: 1.5 }}>
              Get your keys from{' '}
              <a
                href="https://dashboard.clerk.com"
                target="_blank"
                rel="noreferrer"
                style={{ color: '#4f46e5', fontWeight: 600 }}
              >
                dashboard.clerk.com
              </a>
              , then restart the Vite dev server.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
