#!/usr/bin/env python3
FILE = '/opt/healthcare/frontend/src/pages/Landing.jsx'
with open(FILE, 'r', encoding='utf-8') as f:
    src = f.read()

OLD = """      id: 'virtualcare',
      title: t('landing.audience.virtualcare.title'),
      desc:  t('landing.audience.virtualcare.desc'),
      icon:  <VideocamIcon sx={{ fontSize: 32, color: '#4A4FA8' }} />,
      chips: t('landing.audience.virtualcare.chips', { returnObjects: true }) || [],
      loginPath: '/register?role=virtualcare_admin',
      bg: '#fff', accent: '#4A4FA8',
      cta: t('landing.audience.virtualcare.cta'),
    },
  ];"""

NEW = """      id: 'virtualcare',
      title: t('landing.audience.virtualcare.title'),
      desc:  t('landing.audience.virtualcare.desc'),
      icon:  <VideocamIcon sx={{ fontSize: 32, color: '#4A4FA8' }} />,
      chips: t('landing.audience.virtualcare.chips', { returnObjects: true }) || [],
      loginPath: '/register?role=virtualcare_admin',
      bg: '#fff', accent: '#4A4FA8',
      cta: t('landing.audience.virtualcare.cta'),
    },
    {
      id: 'ambulance',
      title: 'For Ambulance Services',
      desc:  '24/7 emergency dispatch, real-time GPS tracking, driver management and trip history — all in one platform.',
      icon:  <LocalShippingIcon sx={{ fontSize: 32, color: '#C62828' }} />,
      chips: ['Emergency Dispatch', 'GPS Tracking', 'Driver App', 'Trip History'],
      loginPath: '/login?persona=ambulance',
      bg: '#fff', accent: '#C62828',
      cta: 'JOIN AMBULANCE NETWORK',
    },
  ];"""

if OLD in src:
    src = src.replace(OLD, NEW, 1)
    print('OK: ambulance card added')
else:
    print('MISS')

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(src)
