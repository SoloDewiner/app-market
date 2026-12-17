const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Product = require('./models/Product');
const ProductPlan = require('./models/ProductPlan');
const ProductSubscription = require('./models/ProductSubscription');
const Ticket = require('./models/Ticket');
const TicketMessage = require('./models/TicketMessage');

// Load environment variables
dotenv.config();

// Database connection
const dbHost = process.env.DB_HOST || 'db';
const dbName = process.env.DB_NAME || 'app_db';
const mongoURI = `mongodb://${dbHost}:27017/${dbName}`;

const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true
};

// Password for all test users
const DEFAULT_PASSWORD = 'test1234';

// Balance is now calculated dynamically from Payment records
// No need for initial balance mock data

// Test products data
const TEST_PRODUCTS = [
  {
    name: 'Premium Analytics Suite',
    username: 'analytics-suite',
    description: 'Advanced analytics and reporting tools for businesses. Track KPIs, generate custom reports, and gain actionable insights.',
    icon: 'https://placehold.co/400x400/3b82f6/white?text=Analytics',
    productType: 'application',
    status: 'active',
    isPublic: true,
    category: 'Productivity',
    tags: ['analytics', 'business', 'reporting', 'data'],
    pricingModel: 'subscription',
    deliveryConfig: {
      downloadUrl: 'https://example.com/download/analytics-suite',
      version: '2.1.0',
      platform: ['windows', 'mac', 'linux']
    }
  },
  {
    name: 'Cloud Storage Pro',
    username: 'cloud-storage-pro',
    description: 'Secure cloud storage with advanced collaboration features. Share files, collaborate in real-time, and keep your data safe.',
    icon: 'https://placehold.co/400x400/10b981/white?text=Storage',
    productType: 'service',
    status: 'active',
    isPublic: true,
    category: 'Storage',
    tags: ['cloud', 'storage', 'collaboration', 'backup'],
    pricingModel: 'subscription',
    deliveryConfig: {
      apiEndpoint: 'https://api.cloudstorage.com',
      webhookUrl: 'https://api.cloudstorage.com/webhook',
      redirectUrl: 'https://cloudstorage.com/dashboard'
    }
  },
  {
    name: 'Mobile App Development Course',
    username: 'mobile-dev-course',
    description: 'Comprehensive course on mobile app development for iOS and Android. Learn React Native, Swift, and Kotlin from industry experts.',
    icon: 'https://placehold.co/400x400/8b5cf6/white?text=Course',
    productType: 'digital_content',
    status: 'active',
    isPublic: true,
    category: 'Education',
    tags: ['mobile', 'development', 'course', 'programming'],
    pricingModel: 'one_time',
    deliveryConfig: {
      contentUrl: 'https://learn.example.com/mobile-dev',
      contentType: 'course'
    }
  },
  {
    name: 'AI Content Generator API',
    username: 'ai-content-api',
    description: 'Powerful AI-powered API for generating high-quality content, images, and code. Integrate cutting-edge AI into your applications.',
    icon: 'https://placehold.co/400x400/ec4899/white?text=AI+API',
    productType: 'api_access',
    status: 'active',
    isPublic: true,
    category: 'AI & Machine Learning',
    tags: ['ai', 'api', 'content', 'automation'],
    pricingModel: 'usage_based',
    deliveryConfig: {
      apiEndpoint: 'https://api.aicontentgen.com/v1',
      webhookUrl: 'https://api.aicontentgen.com/webhook',
      redirectUrl: 'https://aicontentgen.com/dashboard'
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'api_calls', value: 1000, unit: 'requests' },
        { name: 'tokens', value: 100000, unit: 'tokens' }
      ]
    }
  },
  {
    name: 'Premium WordPress Theme',
    username: 'premium-wp-theme',
    description: 'Beautiful, responsive WordPress theme with drag-and-drop builder. Perfect for businesses, portfolios, and blogs.',
    icon: 'https://placehold.co/400x400/f59e0b/white?text=WP',
    productType: 'digital_content',
    status: 'active',
    isPublic: true,
    category: 'Web Design',
    tags: ['wordpress', 'theme', 'web', 'design'],
    pricingModel: 'one_time',
    deliveryConfig: {
      contentUrl: 'https://downloads.example.com/wp-theme',
      contentType: 'software'
    }
  },
  {
    name: 'SaaS Monitoring Platform',
    username: 'saas-monitoring',
    description: 'Complete monitoring solution for SaaS applications. Track uptime, performance, errors, and user analytics in real-time.',
    icon: 'https://placehold.co/400x400/06b6d4/white?text=Monitor',
    productType: 'website_subscription',
    status: 'active',
    isPublic: true,
    category: 'DevOps',
    tags: ['monitoring', 'saas', 'analytics', 'devops'],
    pricingModel: 'subscription',
    deliveryConfig: {
      redirectUrl: 'https://monitoring.example.com/dashboard',
      apiEndpoint: 'https://api.monitoring.example.com'
    }
  },
  {
    name: 'Smart Home Controller',
    username: 'smart-home-hub',
    description: 'Central hub for controlling all your smart home devices. Compatible with major brands and protocols.',
    icon: 'https://placehold.co/400x400/f43f5e/white?text=Home',
    productType: 'physical',
    status: 'active',
    isPublic: true,
    category: 'IoT & Hardware',
    tags: ['smart-home', 'iot', 'hardware', 'automation'],
    pricingModel: 'one_time',
    deliveryConfig: {
      shippingRequired: true,
      weight: 450,
      dimensions: { length: 15, width: 10, height: 5 }
    }
  },
  {
    name: 'Video Editing Masterclass',
    username: 'video-editing-course',
    description: 'Professional video editing course covering Adobe Premiere Pro, After Effects, and DaVinci Resolve. 50+ hours of content.',
    icon: 'https://placehold.co/400x400/a855f7/white?text=Video',
    productType: 'digital_content',
    status: 'active',
    isPublic: true,
    category: 'Education',
    tags: ['video', 'editing', 'course', 'creative'],
    pricingModel: 'one_time',
    deliveryConfig: {
      contentUrl: 'https://learn.example.com/video-editing',
      contentType: 'course'
    }
  },
  {
    name: 'AI Content Generator',
    username: 'ai-content-generator',
    description: 'Advanced AI-powered content creation tool. Generate blog posts, social media content, and marketing copy with GPT-4 integration.',
    icon: 'https://placehold.co/400x400/10b981/white?text=AI',
    productType: 'website_subscription',
    status: 'active',
    isPublic: true,
    category: 'Marketing',
    tags: ['ai', 'content', 'marketing', 'automation'],
    pricingModel: 'subscription',
    deliveryConfig: {
      redirectUrl: 'https://ai-writer.example.com/dashboard',
      apiEndpoint: 'https://api.ai-writer.example.com'
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'words_generated', value: 50000, unit: 'words' },
        { name: 'api_requests', value: 1000, unit: 'requests' }
      ]
    }
  },
  {
    name: 'E-Commerce Platform',
    username: 'ecommerce-platform',
    description: 'Complete e-commerce solution with inventory management, payment processing, and analytics dashboard.',
    icon: 'https://placehold.co/400x400/6366f1/white?text=Shop',
    productType: 'website_subscription',
    status: 'active',
    isPublic: true,
    category: 'Business',
    tags: ['ecommerce', 'shop', 'online-store', 'sales'],
    pricingModel: 'subscription',
    deliveryConfig: {
      redirectUrl: 'https://shop-admin.example.com',
      apiEndpoint: 'https://api.shop-platform.example.com'
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'products', value: 1000, unit: 'products' },
        { name: 'orders', value: 10000, unit: 'orders' }
      ]
    }
  },
  {
    name: 'VPN Service Pro',
    username: 'vpn-service-pro',
    description: 'Secure and fast VPN service with servers in 50+ countries. Military-grade encryption and no-logs policy.',
    icon: 'https://placehold.co/400x400/ef4444/white?text=VPN',
    productType: 'website_subscription',
    status: 'active',
    isPublic: true,
    category: 'Security',
    tags: ['vpn', 'privacy', 'security', 'proxy'],
    pricingModel: 'subscription',
    deliveryConfig: {
      downloadUrl: 'https://downloads.example.com/vpn-client',
      version: '3.2.1',
      platform: ['windows', 'mac', 'linux', 'android', 'ios']
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'bandwidth', value: 10000, unit: 'GB' },
        { name: 'simultaneous_devices', value: 5, unit: 'devices' }
      ]
    }
  },
  {
    name: 'Project Management Suite',
    username: 'project-mgmt-suite',
    description: 'Comprehensive project management tool with kanban boards, Gantt charts, time tracking, and team collaboration.',
    icon: 'https://placehold.co/400x400/f97316/white?text=PM',
    productType: 'website_subscription',
    status: 'active',
    isPublic: true,
    category: 'Productivity',
    tags: ['project', 'management', 'kanban', 'team'],
    pricingModel: 'subscription',
    deliveryConfig: {
      redirectUrl: 'https://projects.example.com/dashboard',
      apiEndpoint: 'https://api.projects.example.com'
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'projects', value: 50, unit: 'projects' },
        { name: 'team_members', value: 20, unit: 'users' }
      ]
    }
  },
  {
    name: 'Email Marketing Automation',
    username: 'email-marketing-pro',
    description: 'Powerful email marketing platform with automation workflows, A/B testing, and detailed analytics.',
    icon: 'https://placehold.co/400x400/0ea5e9/white?text=Email',
    productType: 'website_subscription',
    status: 'active',
    isPublic: true,
    category: 'Marketing',
    tags: ['email', 'marketing', 'automation', 'newsletter'],
    pricingModel: 'subscription',
    deliveryConfig: {
      redirectUrl: 'https://email-marketing.example.com',
      apiEndpoint: 'https://api.email-marketing.example.com'
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'subscribers', value: 5000, unit: 'contacts' },
        { name: 'monthly_emails', value: 50000, unit: 'emails' }
      ]
    }
  },
  {
    name: 'Stock Photo Collection',
    username: 'stock-photo-collection',
    description: 'Premium collection of high-quality stock photos and illustrations. Royalty-free license for commercial use.',
    icon: 'https://placehold.co/400x400/ec4899/white?text=Photo',
    productType: 'digital_content',
    status: 'active',
    isPublic: true,
    category: 'Media',
    tags: ['photos', 'images', 'stock', 'creative'],
    pricingModel: 'one_time',
    deliveryConfig: {
      contentUrl: 'https://photos.example.com/collection',
      contentType: 'software'
    }
  },
  {
    name: 'Fitness Tracking App',
    username: 'fitness-tracker-pro',
    description: 'Advanced fitness tracking with workout plans, nutrition logging, and progress analytics.',
    icon: 'https://placehold.co/400x400/14b8a6/white?text=Fit',
    productType: 'application',
    status: 'active',
    isPublic: true,
    category: 'Health',
    tags: ['fitness', 'health', 'workout', 'tracking'],
    pricingModel: 'subscription',
    deliveryConfig: {
      downloadUrl: 'https://downloads.example.com/fitness-app',
      version: '2.5.0',
      platform: ['android', 'ios']
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'workout_plans', value: 100, unit: 'plans' },
        { name: 'nutrition_entries', value: 1000, unit: 'entries' }
      ]
    }
  }
];

// Test product plans
const TEST_PLANS = [
  // Plans for Premium Analytics Suite
  {
    name: 'Basic Plan',
    planId: 'basic-analytics',
    description: 'Essential analytics features for small businesses',
    productUsername: 'analytics-suite',
    pricing: {
      amount: 9.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Basic reports', description: 'Access to basic reporting features' },
      { name: 'Email support', description: 'Standard email support' },
      { name: 'Data points', description: 'Up to 1000 data points', value: 1000 }
    ],
    productId: null // Will be set during creation
  },
  {
    name: 'Professional Plan',
    planId: 'pro-analytics',
    description: 'Advanced analytics with real-time data and custom reports',
    productUsername: 'analytics-suite',
    pricing: {
      amount: 29.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Real-time analytics', description: 'Real-time data processing' },
      { name: 'Custom reports', description: 'Create custom reports' },
      { name: 'Priority support', description: 'Priority email and chat support' },
      { name: 'Data points', description: 'Up to 10000 data points', value: 10000 }
    ],
    productId: null
  },
  {
    name: 'Enterprise Plan',
    planId: 'enterprise-analytics',
    description: 'Full-featured analytics with dedicated support',
    productUsername: 'analytics-suite',
    pricing: {
      amount: 99.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Unlimited data points', description: 'Unlimited data processing' },
      { name: 'Dedicated account manager', description: 'Personal account manager' },
      { name: '24/7 support', description: 'Round-the-clock support' },
      { name: 'Custom integrations', description: 'Custom API integrations' }
    ],
    productId: null
  },
  // Plans for Cloud Storage Pro
  {
    name: 'Starter',
    planId: 'starter-storage',
    description: 'Perfect for individuals and small teams',
    productUsername: 'cloud-storage-pro',
    pricing: {
      amount: 4.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Storage', description: '100GB storage space', value: '100GB' },
      { name: 'File sharing', description: 'Basic file sharing capabilities' },
      { name: 'Collaboration', description: 'Basic collaboration features' }
    ],
    productId: null
  },
  {
    name: 'Business',
    planId: 'business-storage',
    description: 'Advanced features for growing businesses',
    productUsername: 'cloud-storage-pro',
    pricing: {
      amount: 19.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Storage', description: '1TB storage space', value: '1TB' },
      { name: 'Advanced sharing', description: 'Advanced file sharing' },
      { name: 'Team collaboration', description: 'Team collaboration tools' },
      { name: 'File versioning', description: 'File version history' }
    ],
    productId: null
  },
  {
    name: 'Enterprise Storage',
    planId: 'enterprise-storage',
    description: 'Unlimited storage with enterprise-grade security',
    productUsername: 'cloud-storage-pro',
    pricing: {
      amount: 49.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Storage', description: 'Unlimited storage space', value: 'Unlimited' },
      { name: 'Advanced security', description: 'Enterprise-grade security' },
      { name: 'Dedicated support', description: 'Dedicated support team' },
      { name: 'Custom integrations', description: 'Custom API integrations' }
    ],
    productId: null
  },
  // Plans for Video Editing Masterclass
  {
    name: 'Course Access',
    planId: 'video-course-full',
    description: 'Lifetime access to complete video editing course',
    productUsername: 'video-editing-course',
    pricing: {
      amount: 199.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Course access', description: '50+ hours of video content' },
      { name: 'Project files', description: 'Download project files' },
      { name: 'Certificate', description: 'Certificate of completion' },
      { name: 'Lifetime updates', description: 'Free course updates' }
    ],
    productId: null
  },
  // Plans for AI Content Generator
  {
    name: 'Starter AI',
    planId: 'starter-ai',
    description: 'Perfect for small content creators',
    productUsername: 'ai-content-generator',
    pricing: {
      amount: 14.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Word generation', description: '10,000 words per month', value: 10000 },
      { name: 'Templates', description: '50+ content templates' },
      { name: 'Basic AI', description: 'GPT-3.5 integration' },
      { name: 'Export formats', description: 'TXT, PDF, DOCX' }
    ],
    productId: null
  },
  {
    name: 'Creator Pro',
    planId: 'creator-ai-pro',
    description: 'Professional content generation with GPT-4',
    productUsername: 'ai-content-generator',
    pricing: {
      amount: 39.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Word generation', description: '50,000 words per month', value: 50000 },
      { name: 'Templates', description: '200+ content templates' },
      { name: 'Advanced AI', description: 'GPT-4 integration' },
      { name: 'API access', description: 'REST API access' },
      { name: 'Brand voice', description: 'Custom brand voice training' }
    ],
    productId: null
  },
  // Plans for E-Commerce Platform
  {
    name: 'Basic Shop',
    planId: 'basic-ecommerce',
    description: 'Start your online store',
    productUsername: 'ecommerce-platform',
    pricing: {
      amount: 29.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Products', description: 'Up to 100 products', value: 100 },
      { name: 'Storage', description: '5GB product storage' },
      { name: 'Payment gateway', description: 'Integrated payment processing' },
      { name: 'Basic analytics', description: 'Sales and visitor analytics' }
    ],
    productId: null
  },
  {
    name: 'Business Store',
    planId: 'business-ecommerce',
    description: 'Scale your e-commerce business',
    productUsername: 'ecommerce-platform',
    pricing: {
      amount: 79.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Products', description: 'Up to 5000 products', value: 5000 },
      { name: 'Storage', description: '100GB product storage' },
      { name: 'Multi-channel', description: 'Sell on multiple platforms' },
      { name: 'Advanced analytics', description: 'Detailed business insights' },
      { name: 'API access', description: 'Full REST API' }
    ],
    productId: null
  },
  // Plans for VPN Service Pro
  {
    name: 'VPN Basic',
    planId: 'vpn-basic',
    description: 'Secure browsing for individuals',
    productUsername: 'vpn-service-pro',
    pricing: {
      amount: 9.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Bandwidth', description: '500GB monthly bandwidth', value: '500GB' },
      { name: 'Servers', description: '20+ server locations' },
      { name: 'Devices', description: 'Up to 3 devices', value: 3 },
      { name: 'Speed', description: 'Standard connection speed' }
    ],
    productId: null
  },
  {
    name: 'VPN Unlimited',
    planId: 'vpn-unlimited',
    description: 'Unlimited secure access',
    productUsername: 'vpn-service-pro',
    pricing: {
      amount: 19.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Bandwidth', description: 'Unlimited bandwidth', value: 'Unlimited' },
      { name: 'Servers', description: '50+ server locations' },
      { name: 'Devices', description: 'Up to 10 devices', value: 10 },
      { name: 'Speed', description: 'Premium connection speed' },
      { name: 'Dedicated IP', description: 'Dedicated IP address option' }
    ],
    productId: null
  },
  // Plans for Project Management Suite
  {
    name: 'Team Plan',
    planId: 'pm-team',
    description: 'Collaborate with your team',
    productUsername: 'project-mgmt-suite',
    pricing: {
      amount: 24.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Projects', description: 'Up to 20 projects', value: 20 },
      { name: 'Team members', description: 'Up to 10 users', value: 10 },
      { name: 'Kanban boards', description: 'Unlimited kanban boards' },
      { name: 'Time tracking', description: 'Built-in time tracking' },
      { name: 'Reports', description: 'Basic project reports' }
    ],
    productId: null
  },
  {
    name: 'Enterprise PM',
    planId: 'pm-enterprise',
    description: 'Complete project management solution',
    productUsername: 'project-mgmt-suite',
    pricing: {
      amount: 99.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Projects', description: 'Unlimited projects', value: 'Unlimited' },
      { name: 'Team members', description: 'Unlimited users', value: 'Unlimited' },
      { name: 'Advanced features', description: 'Gantt charts, roadmaps' },
      { name: 'Integrations', description: '100+ tool integrations' },
      { name: 'Priority support', description: '24/7 priority support' }
    ],
    productId: null
  },
  // Plans for Email Marketing Automation
  {
    name: 'Email Starter',
    planId: 'email-starter',
    description: 'Start your email marketing journey',
    productUsername: 'email-marketing-pro',
    pricing: {
      amount: 19.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Subscribers', description: 'Up to 1,000 contacts', value: 1000 },
      { name: 'Monthly emails', description: '10,000 emails per month', value: 10000 },
      { name: 'Automation', description: 'Basic automation workflows' },
      { name: 'Templates', description: '100+ email templates' }
    ],
    productId: null
  },
  {
    name: 'Email Pro',
    planId: 'email-pro',
    description: 'Professional email marketing',
    productUsername: 'email-marketing-pro',
    pricing: {
      amount: 49.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Subscribers', description: 'Up to 10,000 contacts', value: 10000 },
      { name: 'Monthly emails', description: '100,000 emails per month', value: 100000 },
      { name: 'Advanced automation', description: 'Multi-trigger workflows' },
      { name: 'A/B testing', description: 'Advanced A/B testing' },
      { name: 'Dedicated IP', description: 'Dedicated sending IP' }
    ],
    productId: null
  },
  // Plans for Stock Photo Collection
  {
    name: 'Photo Bundle',
    planId: 'photo-bundle',
    description: 'Complete stock photo collection',
    productUsername: 'stock-photo-collection',
    pricing: {
      amount: 149.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Photos', description: '10,000+ high-quality photos', value: 10000 },
      { name: 'License', description: 'Royalty-free commercial use' },
      { name: 'Categories', description: '50+ categories' },
      { name: 'Updates', description: 'Free monthly updates' }
    ],
    productId: null
  },
  // Plans for Fitness Tracking App
  {
    name: 'Fitness Basic',
    planId: 'fitness-basic',
    description: 'Start your fitness journey',
    productUsername: 'fitness-tracker-pro',
    pricing: {
      amount: 7.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Workout plans', description: '25 workout plans', value: 25 },
      { name: 'Nutrition tracking', description: 'Basic food database' },
      { name: 'Progress tracking', description: 'Weight and measurement tracking' },
      { name: 'Community', description: 'Access to community forums' }
    ],
    productId: null
  },
  {
    name: 'Fitness Elite',
    planId: 'fitness-elite',
    description: 'Complete fitness solution',
    productUsername: 'fitness-tracker-pro',
    pricing: {
      amount: 19.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Workout plans', description: '100+ workout plans', value: 100 },
      { name: 'Nutrition tracking', description: 'Advanced nutrition analysis' },
      { name: 'Personal coaching', description: 'AI personal trainer' },
      { name: 'Live classes', description: 'Access to live workout classes' },
      { name: 'Custom plans', description: 'Custom workout plans' }
    ],
    productId: null
  },
  // Plans for Mobile App Development Course
  {
    name: 'Full Course Access',
    planId: 'mobile-course-full',
    description: 'Complete mobile development course with lifetime access',
    productUsername: 'mobile-dev-course',
    pricing: {
      amount: 299.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Course content', description: '80+ hours of video content' },
      { name: 'Technologies', description: 'React Native, Swift, Kotlin' },
      { name: 'Projects', description: '10+ real-world projects' },
      { name: 'Certificate', description: 'Certificate of completion' },
      { name: 'Lifetime access', description: 'Lifetime access with updates' }
    ],
    productId: null
  },
  {
    name: 'Course + Mentorship',
    planId: 'mobile-course-mentorship',
    description: 'Course with 3 months of 1-on-1 mentorship',
    productUsername: 'mobile-dev-course',
    pricing: {
      amount: 599.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Course content', description: '80+ hours of video content' },
      { name: 'Mentorship', description: '3 months of 1-on-1 mentorship' },
      { name: 'Code reviews', description: 'Personal code reviews' },
      { name: 'Career support', description: 'Job search assistance' },
      { name: 'Priority support', description: '24-hour response time' }
    ],
    productId: null
  },
  // Plans for AI Content Generator API
  {
    name: 'API Starter',
    planId: 'api-starter',
    description: 'Get started with AI API integration',
    productUsername: 'ai-content-api',
    pricing: {
      amount: 29.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'API calls', description: '1,000 API calls per month', value: 1000 },
      { name: 'Tokens', description: '100,000 tokens per month', value: 100000 },
      { name: 'Models', description: 'GPT-3.5 access' },
      { name: 'Support', description: 'Email support' }
    ],
    usageLimits: [
      { name: 'api_calls', value: 1000, unit: 'requests' },
      { name: 'tokens', value: 100000, unit: 'tokens' }
    ],
    productId: null
  },
  {
    name: 'API Professional',
    planId: 'api-professional',
    description: 'Professional API access with GPT-4',
    productUsername: 'ai-content-api',
    pricing: {
      amount: 99.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'API calls', description: '10,000 API calls per month', value: 10000 },
      { name: 'Tokens', description: '1,000,000 tokens per month', value: 1000000 },
      { name: 'Models', description: 'GPT-4 and GPT-3.5 access' },
      { name: 'Priority support', description: 'Priority email and chat support' },
      { name: 'Webhooks', description: 'Webhook integrations' }
    ],
    usageLimits: [
      { name: 'api_calls', value: 10000, unit: 'requests' },
      { name: 'tokens', value: 1000000, unit: 'tokens' }
    ],
    productId: null
  },
  {
    name: 'API Enterprise',
    planId: 'api-enterprise',
    description: 'Unlimited API access for large-scale applications',
    productUsername: 'ai-content-api',
    pricing: {
      amount: 499.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'API calls', description: 'Unlimited API calls', value: 'Unlimited' },
      { name: 'Tokens', description: 'Unlimited tokens', value: 'Unlimited' },
      { name: 'Models', description: 'All models including GPT-4' },
      { name: 'Dedicated support', description: '24/7 dedicated support' },
      { name: 'SLA', description: '99.9% uptime SLA' },
      { name: 'Custom models', description: 'Fine-tuned custom models' }
    ],
    productId: null
  },
  // Plans for Premium WordPress Theme
  {
    name: 'Single Site License',
    planId: 'wp-theme-single',
    description: 'Use on one website',
    productUsername: 'premium-wp-theme',
    pricing: {
      amount: 59.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Sites', description: 'Use on 1 website', value: 1 },
      { name: 'Updates', description: '1 year of updates' },
      { name: 'Support', description: '1 year of support' },
      { name: 'Templates', description: '50+ pre-built templates' },
      { name: 'Plugins', description: 'Premium plugins included' }
    ],
    productId: null
  },
  {
    name: 'Unlimited Sites License',
    planId: 'wp-theme-unlimited',
    description: 'Use on unlimited websites',
    productUsername: 'premium-wp-theme',
    pricing: {
      amount: 199.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Sites', description: 'Use on unlimited websites', value: 'Unlimited' },
      { name: 'Updates', description: 'Lifetime updates' },
      { name: 'Support', description: 'Lifetime priority support' },
      { name: 'Templates', description: '100+ pre-built templates' },
      { name: 'Plugins', description: 'All premium plugins included' },
      { name: 'White label', description: 'White label option' }
    ],
    productId: null
  },
  // Plans for SaaS Monitoring Platform
  {
    name: 'Monitoring Starter',
    planId: 'monitoring-starter',
    description: 'Essential monitoring for small apps',
    productUsername: 'saas-monitoring',
    pricing: {
      amount: 19.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Monitors', description: 'Up to 10 monitors', value: 10 },
      { name: 'Check interval', description: '5-minute checks' },
      { name: 'Alerts', description: 'Email alerts' },
      { name: 'Retention', description: '30 days data retention' },
      { name: 'Uptime', description: 'Uptime monitoring' }
    ],
    productId: null
  },
  {
    name: 'Monitoring Pro',
    planId: 'monitoring-pro',
    description: 'Advanced monitoring with analytics',
    productUsername: 'saas-monitoring',
    pricing: {
      amount: 79.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Monitors', description: 'Up to 100 monitors', value: 100 },
      { name: 'Check interval', description: '1-minute checks' },
      { name: 'Alerts', description: 'Email, SMS, Slack alerts' },
      { name: 'Retention', description: '1 year data retention' },
      { name: 'Analytics', description: 'Performance analytics' },
      { name: 'API access', description: 'Full API access' }
    ],
    productId: null
  },
  {
    name: 'Monitoring Enterprise',
    planId: 'monitoring-enterprise',
    description: 'Enterprise-grade monitoring solution',
    productUsername: 'saas-monitoring',
    pricing: {
      amount: 299.99,
      currency: 'USD',
      billingCycle: 'monthly'
    },
    features: [
      { name: 'Monitors', description: 'Unlimited monitors', value: 'Unlimited' },
      { name: 'Check interval', description: '30-second checks' },
      { name: 'Alerts', description: 'All alert channels + custom webhooks' },
      { name: 'Retention', description: 'Unlimited data retention' },
      { name: 'White label', description: 'White label option' },
      { name: 'Dedicated support', description: '24/7 dedicated support' }
    ],
    productId: null
  },
  // Plans for Smart Home Controller
  {
    name: 'Smart Hub Device',
    planId: 'smart-hub-device',
    description: 'Physical smart home controller device',
    productUsername: 'smart-home-hub',
    pricing: {
      amount: 149.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Device', description: 'Smart home hub hardware' },
      { name: 'Compatibility', description: 'Works with 100+ brands' },
      { name: 'Devices', description: 'Control up to 50 devices', value: 50 },
      { name: 'App', description: 'Free mobile app included' },
      { name: 'Warranty', description: '1 year warranty' }
    ],
    productId: null
  },
  {
    name: 'Smart Hub Pro Bundle',
    planId: 'smart-hub-pro',
    description: 'Hub with premium subscription and accessories',
    productUsername: 'smart-home-hub',
    pricing: {
      amount: 299.99,
      currency: 'USD',
      billingCycle: 'one_time'
    },
    features: [
      { name: 'Device', description: 'Smart home hub hardware' },
      { name: 'Devices', description: 'Control unlimited devices', value: 'Unlimited' },
      { name: 'Accessories', description: 'Sensors and remote included' },
      { name: 'Cloud storage', description: '1 year cloud storage' },
      { name: 'Premium features', description: 'Advanced automation' },
      { name: 'Warranty', description: '2 year warranty' }
    ],
    productId: null
  },
  // Additional yearly plans for subscription products
  {
    name: 'Analytics Suite Yearly',
    planId: 'analytics-yearly',
    description: 'Professional analytics - save 20% with annual billing',
    productUsername: 'analytics-suite',
    pricing: {
      amount: 287.88,
      currency: 'USD',
      billingCycle: 'yearly'
    },
    features: [
      { name: 'Real-time analytics', description: 'Real-time data processing' },
      { name: 'Custom reports', description: 'Create custom reports' },
      { name: 'Priority support', description: 'Priority email and chat support' },
      { name: 'Data points', description: 'Up to 10000 data points', value: 10000 },
      { name: 'Savings', description: 'Save 20% vs monthly' }
    ],
    productId: null
  },
  {
    name: 'VPN Quarterly',
    planId: 'vpn-quarterly',
    description: 'VPN service with quarterly billing',
    productUsername: 'vpn-service-pro',
    pricing: {
      amount: 54.99,
      currency: 'USD',
      billingCycle: 'quarterly'
    },
    features: [
      { name: 'Bandwidth', description: 'Unlimited bandwidth', value: 'Unlimited' },
      { name: 'Servers', description: '50+ server locations' },
      { name: 'Devices', description: 'Up to 10 devices', value: 10 },
      { name: 'Speed', description: 'Premium connection speed' },
      { name: 'Savings', description: 'Save 8% vs monthly' }
    ],
    productId: null
  },
  {
    name: 'Fitness Weekly',
    planId: 'fitness-weekly',
    description: 'Try fitness tracking with weekly billing',
    productUsername: 'fitness-tracker-pro',
    pricing: {
      amount: 2.99,
      currency: 'USD',
      billingCycle: 'weekly'
    },
    features: [
      { name: 'Workout plans', description: '25 workout plans', value: 25 },
      { name: 'Nutrition tracking', description: 'Basic food database' },
      { name: 'Progress tracking', description: 'Weight and measurement tracking' },
      { name: 'Flexible', description: 'Cancel anytime' }
    ],
    productId: null
  }
];

async function initDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(mongoURI, mongooseOptions);
    console.log('Connected to MongoDB successfully');
    
    // Clear existing collections (products and related data)
    await Product.deleteMany({});
    await ProductPlan.deleteMany({});
    await ProductSubscription.deleteMany({});
    const Payment = require('./models/Payment');
    await Payment.deleteMany({});
    console.log('Cleared product-related data and payments');
    
    // Check if owner already exists
    const ownerEmail = process.env.OWNER_EMAIL || 'owner@gmail.com';
    await User.deleteMany({ email: { $in: [ownerEmail, ...Array.from({ length: 15 }, (_, i) => `e${i + 1}@gmail.com`)] } });

    const owner = new User({
      email: ownerEmail,
      passwordHash: DEFAULT_PASSWORD,
      displayName: 'Owner User',
      roles: ['owner'],
      isActive: true
    });

    await owner.save();
    console.log(`Created owner account: ${ownerEmail}`);
    // Ensure owner has a profile icon
    if (!owner.selectedIconId || owner.selectedIconId !== 'icon-fox') {
      owner.selectedIconId = 'icon-fox';
      owner.selectedIcon = null;
      owner.profilePicture = null;
      await owner.save();
      console.log('Set owner selectedIconId to icon-fox');
    }
    
    // Create 15 test users (e1@gmail.com through e15@gmail.com)
    for (let i = 1; i <= 15; i++) {
      const email = `e${i}@gmail.com`;
      const user = new User({
        email,
        passwordHash: DEFAULT_PASSWORD, // Pass plain password, model will hash it
        displayName: `Test User ${i}`,
        roles: ['user'],
        isActive: true
      });

      await user.save();
      console.log(`Created test user: ${email}`);
    }

    // Set specific icons for selected users (must exist already)
    const iconAssignments = [
      { email: 'e2@gmail.com', iconId: 'icon-abstract-aurora' },
      { email: 'e6@gmail.com', iconId: 'icon-tree' },
      { email: 'e9@gmail.com', iconId: 'icon-panda' }
    ];
    for (const { email, iconId } of iconAssignments) {
      const user = await User.findOne({ email });
      if (user) {
        if (user.selectedIconId !== iconId) {
          user.selectedIconId = iconId;
          user.selectedIcon = null;
          user.profilePicture = null;
          await user.save();
          console.log(`Set ${email} selectedIconId to ${iconId}`);
        } else {
          console.log(`${email} already has selectedIconId ${iconId}`);
        }
      } else {
        console.log(`User not found for icon assignment: ${email}`);
      }
    }
    
    // Make e1, e2, and e3 admins
    const adminEmails = ['e1@gmail.com', 'e2@gmail.com', 'e3@gmail.com'];
    for (const email of adminEmails) {
      const user = await User.findOne({ email });
      if (user && !user.roles.includes('admin')) {
        user.roles.push('admin');
        await user.save();
        console.log(`Made ${email} an admin`);
      }
    }
    
    // Make e3 admin inactive (but keep user functionality active)
    let e3User = await User.findOne({ email: 'e3@gmail.com' });
    if (e3User && e3User.adminActive) {
      e3User.adminActive = false;
      await e3User.save();
      console.log('Made e3@gmail.com admin inactive');
    }
    
    // Make e8, e9, e10, e13, e14, e15 inactive
    const inactiveEmails = ['e8@gmail.com', 'e9@gmail.com', 'e10@gmail.com', 'e13@gmail.com', 'e14@gmail.com', 'e15@gmail.com'];
    for (const email of inactiveEmails) {
      const user = await User.findOne({ email });
      if (user && user.isActive) {
        user.isActive = false;
        await user.save();
        console.log(`Made ${email} inactive`);
      }
    }
    
    // Create test products
    console.log('\nCreating test products...');
    const createdProducts = [];
    for (const productData of TEST_PRODUCTS) {
      const existingProduct = await Product.findOne({ username: productData.username });
      if (!existingProduct) {
        // Add createdBy field (owner user)
        const productWithOwner = { ...productData, createdBy: owner._id };
        const product = new Product(productWithOwner);
        await product.save();
        createdProducts.push(product);
        console.log(`Created product: ${product.name}`);
      } else {
        console.log(`Product already exists: ${existingProduct.name}`);
        createdProducts.push(existingProduct);
      }
    }
    
    // Create test product plans
    console.log('\nCreating test product plans...');
    const createdPlans = [];
    const productMap = createdProducts.reduce((map, product) => {
      map[product.username] = product;
      return map;
    }, {});
    for (let i = 0; i < TEST_PLANS.length; i++) {
      const planTemplate = TEST_PLANS[i];
      const planData = {
        ...planTemplate,
        features: planTemplate.features ? [...planTemplate.features] : [],
        usageLimits: planTemplate.usageLimits ? [...planTemplate.usageLimits] : [],
        pricing: { ...planTemplate.pricing },
        metadata: planTemplate.metadata ? { ...planTemplate.metadata } : undefined
      };

      const targetProduct = productMap[planTemplate.productUsername] || createdProducts[0];
      planData.productId = targetProduct?._id;
      
      // Add createdBy field (owner user)
      planData.createdBy = owner._id;

      const existingPlan = await ProductPlan.findOne({ planId: planData.planId });
      if (!existingPlan) {
        const plan = new ProductPlan(planData);
        await plan.save();
        createdPlans.push(plan);
        console.log(`Created plan: ${plan.name}`);
      } else {
        console.log(`Plan already exists: ${existingPlan.name}`);
        createdPlans.push(existingPlan);
      }
    }
    
    // Simulate user activities for analytics
    console.log('\nSimulating user activities...');
    const allUsers = await User.find({});
    
    // Update lastLogin for some users to simulate recent activity
    const activeUsers = allUsers.filter(user => user.isActive);
    for (let i = 0; i < activeUsers.length; i++) {
      const user = activeUsers[i];
      
      // Set lastLogin to different times to create activity patterns
      const lastLogin = new Date();
      lastLogin.setDate(lastLogin.getDate() - Math.floor(Math.random() * 7)); // Last 7 days
      user.lastLogin = lastLogin;
      await user.save();
    }
    
    // Create some test subscriptions - more diverse subscriptions across products
    console.log('\nCreating test subscriptions...');
    const userSubscriptions = [
      // Analytics Suite subscriptions
      { userIdx: 0, planIdx: 0 }, // owner subscribes to Basic Analytics
      { userIdx: 1, planIdx: 0 }, // e1 subscribes to Basic Analytics
      { userIdx: 2, planIdx: 1 }, // e2 subscribes to Professional Analytics
      { userIdx: 6, planIdx: 1 }, // e6 subscribes to Professional Analytics
      { userIdx: 11, planIdx: 2 }, // e11 subscribes to Enterprise Analytics
      
      // Cloud Storage subscriptions
      { userIdx: 4, planIdx: 3 }, // e4 subscribes to Starter Storage
      { userIdx: 5, planIdx: 4 }, // e5 subscribes to Business Storage
      { userIdx: 7, planIdx: 4 }, // e7 subscribes to Business Storage
      { userIdx: 12, planIdx: 5 }, // e12 subscribes to Enterprise Storage
      
      // Course subscriptions
      { userIdx: 1, planIdx: 6 }, // e1 subscribes to Course Access
      { userIdx: 4, planIdx: 6 }, // e4 subscribes to Course Access
      
      // AI API subscriptions
      { userIdx: 2, planIdx: 7 }, // e2 subscribes to Starter AI
      { userIdx: 5, planIdx: 8 }, // e5 subscribes to Creator Pro
      
      // E-Commerce subscriptions
      { userIdx: 6, planIdx: 9 }, // e6 subscribes to Basic Shop
      { userIdx: 7, planIdx: 10 }, // e7 subscribes to Business Store
      
      // VPN subscriptions
      { userIdx: 0, planIdx: 11 }, // owner subscribes to VPN Basic
      { userIdx: 11, planIdx: 12 }, // e11 subscribes to VPN Unlimited
      
      // Project Management subscriptions
      { userIdx: 1, planIdx: 13 }, // e1 subscribes to Team Plan
      { userIdx: 12, planIdx: 14 }, // e12 subscribes to Enterprise PM
      
      // Email Marketing subscriptions
      { userIdx: 4, planIdx: 15 }, // e4 subscribes to Email Starter
      { userIdx: 5, planIdx: 16 }, // e5 subscribes to Email Pro
      
      // Stock Photo subscriptions
      { userIdx: 2, planIdx: 17 }, // e2 subscribes to Photo Bundle
      { userIdx: 6, planIdx: 17 }, // e6 subscribes to Photo Bundle
      
      // Fitness subscriptions
      { userIdx: 7, planIdx: 18 }, // e7 subscribes to Fitness Basic
      { userIdx: 11, planIdx: 19 }, // e11 subscribes to Fitness Elite
    ];
    
    for (const sub of userSubscriptions) {
      const user = activeUsers[sub.userIdx];
      const plan = createdPlans[sub.planIdx];
      
      if (user && plan) {
        const now = new Date();
        let endDate = new Date(now);
        let nextBillingDate = null;
        
        // Calculate end date and next billing date based on billing cycle
        switch (plan.pricing.billingCycle) {
          case 'daily':
            endDate.setDate(endDate.getDate() + 1);
            nextBillingDate = new Date(endDate);
            break;
          case 'weekly':
            endDate.setDate(endDate.getDate() + 7);
            nextBillingDate = new Date(endDate);
            break;
          case 'monthly':
            endDate.setMonth(endDate.getMonth() + 1);
            nextBillingDate = new Date(endDate);
            break;
          case 'quarterly':
            endDate.setMonth(endDate.getMonth() + 3);
            nextBillingDate = new Date(endDate);
            break;
          case 'yearly':
            endDate.setFullYear(endDate.getFullYear() + 1);
            nextBillingDate = new Date(endDate);
            break;
          case 'one_time':
            endDate = null;
            nextBillingDate = null;
            break;
          default:
            endDate.setMonth(endDate.getMonth() + 1);
            nextBillingDate = new Date(endDate);
        }
        
        const subscription = new ProductSubscription({
          userId: user._id,
          productId: plan.productId,
          planId: plan._id,
          status: 'active',
          startDate: now,
          endDate: endDate,
          billing: {
            amount: plan.pricing.amount,
            currency: plan.pricing.currency,
            billingCycle: plan.pricing.billingCycle,
            nextBillingDate: nextBillingDate,
            lastBillingDate: now
          }
        });
        
        await subscription.save();
        
        // Create subscription payment record
        const product = await Product.findById(plan.productId);
        const subscriptionPayment = new Payment({
          userId: user._id,
          type: 'subscription',
          status: 'completed',
          method: 'Balance',
          sourceAmount: plan.pricing.amount,
          sourceCurrency: plan.pricing.currency,
          description: `Subscription to ${product ? product.name : 'Unknown Product'} - ${plan.name}`,
          metadata: {
            subscriptionId: subscription._id,
            productId: plan.productId,
            planId: plan._id,
            productName: product ? product.name : 'Unknown Product',
            planName: plan.name
          },
          transactionId: `SUB-TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          orderNumber: `SUB-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
          feeAmount: 0,
          feePercentage: 0,
          totalAmount: plan.pricing.amount,
          expireAt: new Date(Date.now() + 86400000 * 365), // 1 year from now (not really used for completed payments)
          completedAt: now
        });
        await subscriptionPayment.save();
        
        console.log(`Created subscription: ${user.email} -> ${plan.name} (next billing: ${nextBillingDate ? nextBillingDate.toDateString() : 'N/A'})`);
      }
    }
    
    console.log('\nDatabase initialization complete!');
    console.log(`- Owner: ${ownerEmail}`);
    console.log(`- Created 15 test users`);
    console.log(`- Made e1, e2, e3 admins`);
    console.log(`- Made e3 admin inactive (admin access disabled)`);
    console.log(`- Made e8, e9, e10, e13, e14, e15 user inactive (all access disabled)`);
    console.log(`- Created ${createdProducts.length} test products`);
    console.log(`- Created ${createdPlans.length} product plans`);
    console.log(`- Created ${userSubscriptions.length} test subscriptions`);
    
    // Create test invoices for testing expiration
    console.log('\nCreating test invoices...');
    
    // Get user IDs for invoice creation (reuse already fetched users where possible)
    const ownerUser = owner;
    const e1User = await User.findOne({ email: 'e1@gmail.com' });
    const e2User = await User.findOne({ email: 'e2@gmail.com' });
    e3User = await User.findOne({ email: 'e3@gmail.com' });
    const e4User = await User.findOne({ email: 'e4@gmail.com' });
    const e5User = await User.findOne({ email: 'e5@gmail.com' });
    const e6User = await User.findOne({ email: 'e6@gmail.com' });
    const e7User = await User.findOne({ email: 'e7@gmail.com' });
    const e9User = await User.findOne({ email: 'e9@gmail.com' });
    
    const testInvoices = [];
    
    // Helper function to generate random invoices
    const generateRandomInvoices = (user, count, daysBack = 90) => {
      const invoices = [];
      const statuses = ['completed', 'completed', 'completed', 'pending', 'expired', 'cancelled'];
      const amounts = [10, 25, 50, 75, 100, 150, 200, 250, 500, 1000];
      
      for (let i = 0; i < count; i++) {
        const randomDays = Math.floor(Math.random() * daysBack);
        const createdDate = new Date();
        createdDate.setDate(createdDate.getDate() - randomDays);
        
        const expireDate = new Date(createdDate);
        expireDate.setDate(expireDate.getDate() + 3);
        
        const amount = amounts[Math.floor(Math.random() * amounts.length)];
        const feeAmount = (amount * 0.03).toFixed(2);
        const totalAmount = (amount + parseFloat(feeAmount)).toFixed(2);
        const status = randomDays > 3 && Math.random() > 0.3 ? statuses[Math.floor(Math.random() * statuses.length)] : 'pending';
        
        const invoice = {
          userId: user._id,
          type: 'payment',
          method: 'crypto',
          status: status,
          description: `Add funds to account`,
          sourceAmount: amount,
          cryptoAmount: (amount / 40000).toFixed(8),
          cryptoCurrency: 'BTC',
          totalAmount: parseFloat(totalAmount),
          feeAmount: parseFloat(feeAmount),
          feePercentage: 3,
          transactionId: `TXN-${Date.now()}-${i}-${user.email.split('@')[0]}`,
          orderNumber: `ORD-${Date.now()}-${i}-${user.email.split('@')[0]}`,
          createdAt: createdDate,
          expireAt: expireDate
        };
        
        if (status === 'completed') {
          invoice.completedAt = new Date(createdDate.getTime() + Math.random() * 24 * 60 * 60 * 1000);
        }
        
        invoices.push(invoice);
      }
      
      return invoices;
    };
    
    // Generate random invoices for users with custom icons and owner
    testInvoices.push(...generateRandomInvoices(ownerUser, 20, 180)); // Owner: 20 invoices over 6 months
    testInvoices.push(...generateRandomInvoices(e1User, 15, 90));     // e1: 15 invoices over 3 months
    testInvoices.push(...generateRandomInvoices(e2User, 20, 120));    // e2 (icon-abstract-aurora): 20 invoices over 4 months
    testInvoices.push(...generateRandomInvoices(e3User, 12, 60));     // e3: 12 invoices over 2 months
    testInvoices.push(...generateRandomInvoices(e4User, 10, 45));     // e4: 10 invoices over 1.5 months
    testInvoices.push(...generateRandomInvoices(e5User, 18, 75));     // e5: 18 invoices over 2.5 months
    testInvoices.push(...generateRandomInvoices(e6User, 20, 90));     // e6 (icon-tree): 20 invoices over 3 months
    testInvoices.push(...generateRandomInvoices(e7User, 14, 50));     // e7: 14 invoices over 1.7 months
    testInvoices.push(...generateRandomInvoices(e9User, 20, 60));     // e9 (icon-panda): 20 invoices over 2 months
    
    // Add a few specific test invoices for e4 and e5 for testing expiration
    const oldDate1 = new Date();
    oldDate1.setDate(oldDate1.getDate() - 10);
    const expireDate1 = new Date(oldDate1);
    expireDate1.setDate(expireDate1.getDate() + 3);
    
    testInvoices.push({
      userId: e4User._id,
      type: 'payment',
      method: 'crypto',
      status: 'pending',
      description: 'Add funds to account (OLD - should expire)',
      sourceAmount: 50.00,
      cryptoAmount: 0.00125,
      cryptoCurrency: 'BTC',
      totalAmount: 51.50,
      feeAmount: 1.50,
      feePercentage: 3,
      transactionId: `TXN-OLD-${Date.now()}-1`,
      orderNumber: `ORD-OLD-${Date.now()}-1`,
      createdAt: oldDate1,
      expireAt: expireDate1
    });
    
    testInvoices.push({
      userId: e4User._id,
      type: 'payment',
      method: 'crypto',
      status: 'pending',
      description: 'Add funds to account (OLD - should expire)',
      sourceAmount: 100.00,
      cryptoAmount: 0.0025,
      cryptoCurrency: 'BTC',
      totalAmount: 103.00,
      feeAmount: 3.00,
      feePercentage: 3,
      transactionId: `TXN-OLD-${Date.now()}-2`,
      orderNumber: `ORD-OLD-${Date.now()}-2`,
      createdAt: oldDate1,
      expireAt: expireDate1
    });
    
    const recentDate = new Date();
    recentDate.setDate(recentDate.getDate() - 1);
    const expireRecent = new Date(recentDate);
    expireRecent.setDate(expireRecent.getDate() + 3);
    
    testInvoices.push({
      userId: e5User._id,
      type: 'payment',
      method: 'crypto',
      status: 'pending',
      description: 'Add funds to account (RECENT - should not expire)',
      sourceAmount: 75.00,
      cryptoAmount: 0.001875,
      cryptoCurrency: 'BTC',
      totalAmount: 77.25,
      feeAmount: 2.25,
      feePercentage: 3,
      transactionId: `TXN-RECENT-${Date.now()}`,
      orderNumber: `ORD-RECENT-${Date.now()}`,
      createdAt: recentDate,
      expireAt: expireRecent
    });
    
    await Payment.insertMany(testInvoices);
    console.log(`Created ${testInvoices.length} test invoices:`);
    console.log(`- 20 random invoices for owner@gmail.com`);
    console.log(`- 15 random invoices for e1@gmail.com`);
    console.log(`- 20 random invoices for e2@gmail.com (icon-abstract-aurora)`);
    console.log(`- 12 random invoices for e3@gmail.com`);
    console.log(`- 10 random invoices for e4@gmail.com`);
    console.log(`- 18 random invoices for e5@gmail.com`);
    console.log(`- 20 random invoices for e6@gmail.com (icon-tree)`);
    console.log(`- 14 random invoices for e7@gmail.com`);
    console.log(`- 20 random invoices for e9@gmail.com (icon-panda)`);
    console.log(`- 3 specific test invoices for e4 and e5 (expiration testing)`);
    
    // List all users
    console.log('\nAll users in database:');
    allUsers.forEach(user => {
      console.log(`- ${user.email} (${user.displayName}) - Roles: [${user.roles.join(', ')}] - User Active: ${user.isActive} - Admin Active: ${user.adminActive}`);
    });
    
    // Create sample support tickets
    console.log('\n=== CREATING SAMPLE SUPPORT TICKETS ===');
    
    // Clear existing tickets and messages
    await Ticket.deleteMany({});
    await TicketMessage.deleteMany({});
    
    // Get some users for tickets (e1User and e2User are admins)
    const ticketUsers = [e1User, e2User, e3User, e4User, e5User];
    
    const sampleTickets = [];
    const sampleMessages = [];
    
    // Get a sample payment and subscription for tagging
    const samplePayment = await Payment.findOne({ userId: e4User._id, status: 'completed' });
    const sampleSubscription = await ProductSubscription.findOne({ userId: e5User._id, status: 'active' }).populate('productId', 'name');
    
    // Ticket 1: Open ticket from e1 - Financial category
    const ticket1 = new Ticket({
      userId: e1User._id,
      subject: 'Payment not showing in my account',
      status: 'open',
      priority: 'high',
      category: 'financial',
      unreadCountAdmin: 1,
      unreadCountUser: 0,
      lastMessageAt: new Date(),
      lastMessagePreview: 'I made a payment 2 hours ago but it still shows as pending.'
    });
    await ticket1.save();
    sampleTickets.push(ticket1);
    
    const msg1_1 = new TicketMessage({
      ticketId: ticket1._id,
      senderId: e1User._id,
      senderRole: 'user',
      content: 'Hello, I made a payment of $50 about 2 hours ago using Bitcoin but it still shows as pending in my account. The transaction has 6 confirmations already. Can you please check?'
    });
    await msg1_1.save();
    sampleMessages.push(msg1_1);
    
    // Ticket 2: Closed ticket from e2 with conversation - Services category
    const closedDate = new Date();
    closedDate.setDate(closedDate.getDate() - 1);
    
    const ticket2 = new Ticket({
      userId: e2User._id,
      subject: 'How to upgrade my subscription?',
      status: 'closed',
      priority: 'normal',
      category: 'services',
      assignedTo: e1User._id,
      unreadCountAdmin: 0,
      unreadCountUser: 0,
      closedAt: closedDate,
      lastMessageAt: closedDate,
      lastMessagePreview: 'Ticket closed by admin'
    });
    await ticket2.save();
    sampleTickets.push(ticket2);
    
    const msg2_1 = new TicketMessage({
      ticketId: ticket2._id,
      senderId: e2User._id,
      senderRole: 'user',
      content: 'Hi, I want to upgrade from the Basic plan to the Pro plan. How can I do that?',
      createdAt: new Date(closedDate.getTime() - 3600000 * 3)
    });
    await msg2_1.save();
    
    const msg2_2 = new TicketMessage({
      ticketId: ticket2._id,
      senderId: e1User._id,
      senderRole: 'admin',
      content: 'Hello! To upgrade your subscription, go to Dashboard > Subscriptions, find your active subscription, and click the "Upgrade" button. You will see all available upgrade options there.',
      createdAt: new Date(closedDate.getTime() - 3600000 * 2)
    });
    await msg2_2.save();
    
    const msg2_3 = new TicketMessage({
      ticketId: ticket2._id,
      senderId: e2User._id,
      senderRole: 'user',
      content: 'Thank you! I found it and upgraded successfully.',
      createdAt: new Date(closedDate.getTime() - 3600000)
    });
    await msg2_3.save();
    
    const msg2_4 = new TicketMessage({
      ticketId: ticket2._id,
      senderId: null,
      senderRole: 'admin',
      isSystemMessage: true,
      content: 'Ticket closed by admin',
      createdAt: closedDate
    });
    await msg2_4.save();
    
    // Ticket 3: Archived ticket from e3 - Technical category
    const archivedDate = new Date();
    archivedDate.setDate(archivedDate.getDate() - 10);
    
    const ticket3 = new Ticket({
      userId: e3User._id,
      subject: 'Feature request: Dark mode',
      status: 'archived',
      priority: 'low',
      category: 'technical',
      unreadCountAdmin: 0,
      unreadCountUser: 0,
      closedAt: new Date(archivedDate.getTime() - 86400000 * 5),
      archivedAt: archivedDate,
      lastMessageAt: archivedDate,
      lastMessagePreview: 'Ticket archived automatically'
    });
    await ticket3.save();
    sampleTickets.push(ticket3);
    
    const msg3_1 = new TicketMessage({
      ticketId: ticket3._id,
      senderId: e3User._id,
      senderRole: 'user',
      content: 'Would be great to have a dark mode option for the dashboard. It would be easier on the eyes during night time.',
      createdAt: new Date(archivedDate.getTime() - 86400000 * 7)
    });
    await msg3_1.save();
    
    const msg3_2 = new TicketMessage({
      ticketId: ticket3._id,
      senderId: owner._id,
      senderRole: 'owner',
      content: 'Thank you for the suggestion! We have added this to our roadmap. Dark mode is planned for the next major release.',
      createdAt: new Date(archivedDate.getTime() - 86400000 * 6)
    });
    await msg3_2.save();
    
    // Ticket 4: Open urgent ticket from e4 - Technical category (with tagged invoice)
    const ticket4 = new Ticket({
      userId: e4User._id,
      subject: 'Cannot access my purchased product',
      status: 'open',
      priority: 'urgent',
      category: 'technical',
      unreadCountAdmin: 2,
      unreadCountUser: 0,
      lastMessageAt: new Date(),
      lastMessagePreview: 'This is really urgent, I have a deadline tomorrow!',
      // Tagged invoice
      taggedInvoiceId: samplePayment ? samplePayment._id : null,
      taggedInvoiceNumber: samplePayment ? (samplePayment.orderNumber || samplePayment.transactionId) : null
    });
    await ticket4.save();
    sampleTickets.push(ticket4);
    
    const msg4_1 = new TicketMessage({
      ticketId: ticket4._id,
      senderId: e4User._id,
      senderRole: 'user',
      content: 'I purchased the Premium Analytics Suite yesterday but I cannot access it. When I click on the download link, it says "Access Denied".'
    });
    await msg4_1.save();
    
    const msg4_2 = new TicketMessage({
      ticketId: ticket4._id,
      senderId: e4User._id,
      senderRole: 'user',
      content: 'This is really urgent, I have a deadline tomorrow!'
    });
    await msg4_2.save();
    
    // Ticket 5: Open ticket with admin reply from e5 - Financial category
    const ticket5 = new Ticket({
      userId: e5User._id,
      subject: 'Refund request for duplicate payment',
      status: 'open',
      priority: 'high',
      category: 'financial',
      assignedTo: e2User._id,
      unreadCountAdmin: 0,
      unreadCountUser: 1,
      lastMessageAt: new Date(),
      lastMessagePreview: 'I have initiated the refund process. You should see it within 3-5 business days.'
    });
    await ticket5.save();
    sampleTickets.push(ticket5);
    
    const msg5_1 = new TicketMessage({
      ticketId: ticket5._id,
      senderId: e5User._id,
      senderRole: 'user',
      content: 'Hi, I accidentally made two payments for the same subscription. Can I get a refund for the duplicate payment? Transaction IDs: TXN-12345 and TXN-12346',
      isRead: true
    });
    await msg5_1.save();
    
    const msg5_2 = new TicketMessage({
      ticketId: ticket5._id,
      senderId: e2User._id,
      senderRole: 'admin',
      content: 'I have initiated the refund process. You should see it within 3-5 business days. I apologize for the inconvenience.',
      isRead: false
    });
    await msg5_2.save();
    
    // Ticket 6: Open ticket from e5 - Services category (subscription question, with tagged subscription)
    const ticket6 = new Ticket({
      userId: e5User._id,
      subject: 'Question about subscription upgrade',
      status: 'open',
      priority: 'normal',
      category: 'services',
      unreadCountAdmin: 1,
      unreadCountUser: 0,
      lastMessageAt: new Date(Date.now() - 3600000), // 1 hour ago
      lastMessagePreview: 'Can I upgrade my subscription mid-cycle?',
      // Tagged subscription
      taggedSubscriptionId: sampleSubscription ? sampleSubscription._id : null,
      taggedProductName: sampleSubscription ? (sampleSubscription.productId?.name || 'Unknown Product') : null
    });
    await ticket6.save();
    sampleTickets.push(ticket6);
    
    const msg6_1 = new TicketMessage({
      ticketId: ticket6._id,
      senderId: e5User._id,
      senderRole: 'user',
      content: 'Hi, I currently have a Basic subscription. Can I upgrade to Pro mid-cycle? Will I be charged the full price or prorated?'
    });
    await msg6_1.save();
    
    console.log(`Created ${sampleTickets.length} sample support tickets`);
    console.log(`Created ${sampleMessages.length + 10} sample ticket messages`);
    
    // Verification tests
    console.log('\n=== VERIFICATION TESTS ===');
    
    // Test 1: Verify owner exists and has correct role
    const ownerTest = await User.findOne({ email: ownerEmail });
    console.log(`✓ Owner account exists: ${ownerTest ? 'PASS' : 'FAIL'}`);
    console.log(`✓ Owner has correct role: ${ownerTest && ownerTest.roles.includes('owner') ? 'PASS' : 'FAIL'}`);
    console.log(`✓ Owner is active: ${ownerTest && ownerTest.isActive ? 'PASS' : 'FAIL'}`);
    
    // Test 2: Verify admin accounts
    const activeAdmins = await User.find({ roles: 'admin', adminActive: true });
    const inactiveAdmins = await User.find({ roles: 'admin', adminActive: false });
    console.log(`✓ Admin-active admins count (should be 2): ${activeAdmins.length === 2 ? 'PASS' : 'FAIL'} (${activeAdmins.length})`);
    console.log(`✓ Admin-inactive admins count (should be 1): ${inactiveAdmins.length === 1 ? 'PASS' : 'FAIL'} (${inactiveAdmins.length})`);
    
    // Test 3: Verify regular users
    const activeUsersTest = await User.find({ roles: { $nin: ['admin', 'owner'] }, isActive: true });
    const inactiveUsersTest = await User.find({ roles: { $nin: ['admin', 'owner'] }, isActive: false });
    console.log(`✓ User-active regular users count (should be 6): ${activeUsersTest.length === 6 ? 'PASS' : 'FAIL'} (${activeUsersTest.length})`);
    console.log(`✓ User-inactive regular users count (should be 6): ${inactiveUsersTest.length === 6 ? 'PASS' : 'FAIL'} (${inactiveUsersTest.length})`);
    
    // Test 4: Verify products and plans
    const totalProducts = await Product.countDocuments();
    const totalPlans = await ProductPlan.countDocuments();
    const totalSubscriptions = await ProductSubscription.countDocuments();
    console.log(`✓ Total products count (should be 15): ${totalProducts === 15 ? 'PASS' : 'FAIL'} (${totalProducts})`);
    console.log(`✓ Total plans count (should be 36): ${totalPlans === 36 ? 'PASS' : 'FAIL'} (${totalPlans})`);
    console.log(`✓ Total subscriptions count (should be 6): ${totalSubscriptions === 6 ? 'PASS' : 'FAIL'} (${totalSubscriptions})`);
    
    // Test 5: Verify total counts
    const totalUsers = await User.countDocuments();
    console.log(`✓ Total users count (should be 16): ${totalUsers === 16 ? 'PASS' : 'FAIL'} (${totalUsers})`);
    
    // Test 6: Verify invoices
    const totalInvoices = await Payment.countDocuments();
    const pendingInvoices = await Payment.countDocuments({ status: { $in: ['pending', 'new', 'pending_internal'] } });
    const completedInvoices = await Payment.countDocuments({ status: 'completed' });
    console.log(`✓ Total invoices count (should be 152): ${totalInvoices === 152 ? 'PASS' : 'FAIL'} (${totalInvoices})`);
    console.log(`✓ Pending invoices count: ${pendingInvoices}`);
    console.log(`✓ Completed invoices count: ${completedInvoices}`);
    
    console.log('\n=== INITIALIZATION COMPLETE ===');
    
    // Close connection
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
    
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

// Run the initialization
initDatabase();
