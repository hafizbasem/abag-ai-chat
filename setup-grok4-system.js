#!/usr/bin/env node

/**
 * GROK 4 Advanced Chatbot System Setup Script
 * 
 * This script automatically configures the complete GROK 4 system for optimal performance,
 * validates all dependencies, and ensures proper deployment configuration.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class GROK4SystemSetup {
  constructor() {
    this.setupConfig = {
      version: '2.0.0',
      name: 'GROK 4 Advanced Chatbot System',
      description: 'Ultimate AI-powered cryptocurrency analysis platform',
      author: 'AL BLACK ARAKANIAN GUY',
      timestamp: new Date().toISOString()
    };
    
    this.requiredDependencies = [
      '@types/node',
      '@types/react',
      '@types/react-dom',
      'next',
      'react',
      'react-dom',
      'typescript',
      'tailwindcss',
      'autoprefixer',
      'postcss'
    ];
    
    this.environmentVariables = [
      'GROK_API_KEY',
      'COINMARKETCAP_API_KEY',
      'COINGECKO_API_KEY',
      'NEXT_PUBLIC_APP_URL'
    ];
  }

  async runSetup() {
    console.log('🚀 Starting GROK 4 Advanced Chatbot System Setup...\n');
    
    try {
      await this.validateEnvironment();
      await this.installDependencies();
      await this.configureEnvironment();
      await this.setupComponents();
      await this.validateInstallation();
      await this.generateDocumentation();
      
      console.log('✅ GROK 4 System Setup Complete!\n');
      this.displaySuccessMessage();
      
    } catch (error) {
      console.error('❌ Setup failed:', error.message);
      process.exit(1);
    }
  }

  async validateEnvironment() {
    console.log('🔍 Validating environment...');
    
    // Check Node.js version
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    
    if (majorVersion < 18) {
      throw new Error(`Node.js 18+ required. Current version: ${nodeVersion}`);
    }
    
    // Check if package.json exists
    if (!fs.existsSync('package.json')) {
      console.log('📦 Creating package.json...');
      await this.createPackageJson();
    }
    
    console.log('✅ Environment validation complete\n');
  }

  async createPackageJson() {
    const packageJson = {
      name: "grok4-advanced-chatbot",
      version: "2.0.0",
      description: "GROK 4 Advanced AI Chatbot System for Cryptocurrency Analysis",
      main: "index.js",
      scripts: {
        "dev": "next dev",
        "build": "next build",
        "start": "next start",
        "lint": "next lint",
        "setup": "node setup-grok4-system.js",
        "test-api": "node test-real-api.js",
        "deploy": "npm run build && npm run start"
      },
      keywords: [
        "cryptocurrency",
        "ai",
        "grok4",
        "chatbot",
        "blockchain",
        "trading",
        "analysis"
      ],
      author: "AL BLACK ARAKANIAN GUY",
      license: "MIT",
      dependencies: {
        "next": "^15.4.1",
        "react": "^18.3.1",
        "react-dom": "^18.3.1",
        "@types/node": "^20.0.0",
        "@types/react": "^18.0.0",
        "@types/react-dom": "^18.0.0",
        "typescript": "^5.0.0",
        "tailwindcss": "^3.4.0",
        "autoprefixer": "^10.4.0",
        "postcss": "^8.4.0"
      },
      devDependencies: {
        "eslint": "^8.0.0",
        "eslint-config-next": "^15.4.1"
      }
    };
    
    fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
    console.log('✅ package.json created');
  }

  async installDependencies() {
    console.log('📦 Installing dependencies...');
    
    try {
      execSync('npm install', { stdio: 'inherit' });
      console.log('✅ Dependencies installed successfully\n');
    } catch (error) {
      throw new Error('Failed to install dependencies: ' + error.message);
    }
  }

  async configureEnvironment() {
    console.log('⚙️ Configuring environment variables...');
    
    const envTemplate = `# GROK 4 Advanced Chatbot System Environment Configuration
# Generated on ${new Date().toISOString()}

# GROK 4 API Configuration
GROK_API_KEY=your_grok_4_api_key_here
GROK_BASE_URL=https://api.x.ai/v1

# Cryptocurrency Data APIs
COINMARKETCAP_API_KEY=your_coinmarketcap_api_key_here
COINGECKO_API_KEY=your_coingecko_api_key_here

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME="GROK 4 Advanced Chatbot"

# Optional: Advanced Configuration
GROK_MODEL=grok-beta
GROK_TEMPERATURE=0.7
GROK_MAX_TOKENS=4096

# Security
ENABLE_RATE_LIMITING=true
MAX_REQUESTS_PER_MINUTE=100

# Performance
ENABLE_CACHING=true
CACHE_EXPIRY_SECONDS=300

# Analytics
ENABLE_ANALYTICS=true
LOG_LEVEL=info
`;

    if (!fs.existsSync('.env.local')) {
      fs.writeFileSync('.env.local', envTemplate);
      console.log('✅ .env.local template created');
      console.log('📝 Please update .env.local with your actual API keys');
    } else {
      console.log('ℹ️ .env.local already exists');
    }
    
    // Create .env.example for reference
    fs.writeFileSync('.env.example', envTemplate);
    console.log('✅ .env.example created for reference\n');
  }

  async setupComponents() {
    console.log('🔧 Setting up system components...');
    
    // Ensure required directories exist
    const directories = [
      'src',
      'src/app',
      'src/components',
      'src/services',
      'src/config',
      'src/types',
      'src/utils',
      'public'
    ];
    
    directories.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`✅ Created directory: ${dir}`);
      }
    });

    // Create Next.js configuration
    await this.createNextConfig();
    
    // Create Tailwind configuration
    await this.createTailwindConfig();
    
    // Create TypeScript configuration
    await this.createTSConfig();
    
    console.log('✅ System components configured\n');
  }

  async createNextConfig() {
    const nextConfig = `/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true,
  },
  env: {
    GROK_API_KEY: process.env.GROK_API_KEY,
    COINMARKETCAP_API_KEY: process.env.COINMARKETCAP_API_KEY,
    COINGECKO_API_KEY: process.env.COINGECKO_API_KEY,
  },
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
    responseLimit: '8mb',
  },
  headers: async () => {
    return [
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 's-maxage=30, stale-while-revalidate=59',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
`;

    fs.writeFileSync('next.config.js', nextConfig);
    console.log('✅ next.config.js created');
  }

  async createTailwindConfig() {
    const tailwindConfig = `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        dark: '#0a0a0f',
        'dark-lighter': '#1a1a2e',
      },
      animation: {
        'gradient-x': 'gradient-x 15s ease infinite',
        'gradient-y': 'gradient-y 15s ease infinite',
        'gradient-xy': 'gradient-xy 15s ease infinite',
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slideInLeft': 'slideInLeft 0.5s ease-out',
        'slideInRight': 'slideInRight 0.5s ease-out',
        'fadeInUp': 'fadeInUp 0.6s ease-out',
        'gradientShift': 'gradientShift 20s ease infinite',
      },
      keyframes: {
        'gradient-y': {
          '0%, 100%': {
            transform: 'translateY(0%)',
          },
          '50%': {
            transform: 'translateY(-100%)',
          },
        },
        'gradient-x': {
          '0%, 100%': {
            transform: 'translateX(0%)',
          },
          '50%': {
            transform: 'translateX(-100%)',
          },
        },
        'gradient-xy': {
          '0%, 100%': {
            transform: 'translate(0%, 0%)',
          },
          '25%': {
            transform: 'translate(-100%, 0%)',
          },
          '50%': {
            transform: 'translate(-100%, -100%)',
          },
          '75%': {
            transform: 'translate(0%, -100%)',
          },
        },
        'pulse-glow': {
          '0%, 100%': {
            opacity: '1',
            transform: 'scale(1)',
          },
          '50%': {
            opacity: '.8',
            transform: 'scale(1.05)',
          },
        },
        'slideInLeft': {
          '0%': {
            transform: 'translateX(-100%)',
            opacity: '0',
          },
          '100%': {
            transform: 'translateX(0)',
            opacity: '1',
          },
        },
        'slideInRight': {
          '0%': {
            transform: 'translateX(100%)',
            opacity: '0',
          },
          '100%': {
            transform: 'translateX(0)',
            opacity: '1',
          },
        },
        'fadeInUp': {
          '0%': {
            transform: 'translateY(30px)',
            opacity: '0',
          },
          '100%': {
            transform: 'translateY(0)',
            opacity: '1',
          },
        },
        'gradientShift': {
          '0%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
          '100%': { 'background-position': '0% 50%' },
        },
      },
    },
  },
  plugins: [],
};
`;

    fs.writeFileSync('tailwind.config.js', tailwindConfig);
    console.log('✅ tailwind.config.js created');
  }

  async createTSConfig() {
    const tsConfig = {
      compilerOptions: {
        target: "es5",
        lib: ["dom", "dom.iterable", "es6"],
        allowJs: true,
        skipLibCheck: true,
        strict: true,
        noEmit: true,
        esModuleInterop: true,
        module: "esnext",
        moduleResolution: "bundler",
        resolveJsonModule: true,
        isolatedModules: true,
        jsx: "preserve",
        incremental: true,
        plugins: [
          {
            name: "next"
          }
        ],
        baseUrl: ".",
        paths: {
          "@/*": ["./src/*"],
          "@/components/*": ["./src/components/*"],
          "@/services/*": ["./src/services/*"],
          "@/config/*": ["./src/config/*"],
          "@/types/*": ["./src/types/*"],
          "@/utils/*": ["./src/utils/*"]
        }
      },
      include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
      exclude: ["node_modules"]
    };

    fs.writeFileSync('tsconfig.json', JSON.stringify(tsConfig, null, 2));
    console.log('✅ tsconfig.json created');
  }

  async validateInstallation() {
    console.log('🔍 Validating installation...');
    
    const validationResults = {
      dependencies: this.validateDependencies(),
      environment: this.validateEnvironmentVars(),
      components: this.validateComponents(),
      configuration: this.validateConfiguration()
    };
    
    const issues = [];
    
    Object.entries(validationResults).forEach(([category, isValid]) => {
      if (isValid) {
        console.log(`✅ ${category} validation passed`);
      } else {
        console.log(`❌ ${category} validation failed`);
        issues.push(category);
      }
    });
    
    if (issues.length > 0) {
      console.log(`\n⚠️ Issues found in: ${issues.join(', ')}`);
      console.log('Please review and fix the issues before proceeding.\n');
    } else {
      console.log('✅ All validations passed\n');
    }
  }

  validateDependencies() {
    try {
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      const installedDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };
      
      return this.requiredDependencies.every(dep => dep in installedDeps);
    } catch {
      return false;
    }
  }

  validateEnvironmentVars() {
    return fs.existsSync('.env.local') || fs.existsSync('.env');
  }

  validateComponents() {
    const requiredFiles = [
      'src/components/AdvancedGROKChatbot.tsx',
      'src/services/grok4-api.ts',
      'src/config/grok4-config.ts'
    ];
    
    return requiredFiles.every(file => fs.existsSync(file));
  }

  validateConfiguration() {
    const configFiles = [
      'next.config.js',
      'tailwind.config.js',
      'tsconfig.json'
    ];
    
    return configFiles.every(file => fs.existsSync(file));
  }

  async generateDocumentation() {
    console.log('📚 Generating system documentation...');
    
    const readmeContent = `# GROK 4 Advanced Chatbot System

## Quick Start

1. **Install dependencies:**
   \`\`\`bash
   npm install
   \`\`\`

2. **Configure environment:**
   - Copy \`.env.example\` to \`.env.local\`
   - Add your API keys

3. **Start development server:**
   \`\`\`bash
   npm run dev
   \`\`\`

4. **Open application:**
   Visit [http://localhost:3000](http://localhost:3000)

## API Keys Required

- **GROK API Key**: Get from X.AI platform
- **CoinMarketCap API Key**: Get from coinmarketcap.com
- **CoinGecko API Key**: Optional, from coingecko.com

## Features

- 🤖 Advanced GROK 4 AI integration
- 📊 Real-time cryptocurrency analysis
- 🔮 AI-powered price predictions
- ⚠️ Comprehensive risk assessment
- 💼 Portfolio optimization
- 🔍 Market sentiment analysis

## Commands

- \`/analyze market\` - Comprehensive market analysis
- \`/predict [SYMBOL]\` - AI price predictions
- \`/risk assessment\` - Risk evaluation
- \`/recommend portfolio\` - Portfolio optimization

## Documentation

See \`GROK4_ADVANCED_DOCUMENTATION.md\` for complete documentation.

---

**Setup completed on:** ${new Date().toISOString()}
**System version:** ${this.setupConfig.version}
`;

    fs.writeFileSync('README.md', readmeContent);
    console.log('✅ README.md generated');
    
    // Create package scripts helper
    const scriptsHelper = `#!/bin/bash

# GROK 4 System Helper Scripts

echo "🚀 GROK 4 Advanced Chatbot System"
echo "=================================="
echo ""
echo "Available commands:"
echo "  npm run dev      - Start development server"
echo "  npm run build    - Build for production"
echo "  npm run start    - Start production server"
echo "  npm run setup    - Run system setup"
echo "  npm run test-api - Test API connections"
echo ""
echo "Quick start:"
echo "1. Configure .env.local with your API keys"
echo "2. Run 'npm run dev' to start development"
echo "3. Visit http://localhost:3000"
echo ""
`;

    fs.writeFileSync('scripts.sh', scriptsHelper);
    console.log('✅ Helper scripts created\n');
  }

  displaySuccessMessage() {
    console.log(`
🎉 GROK 4 Advanced Chatbot System Setup Complete!

📋 Next Steps:
1. Configure your API keys in .env.local
2. Run 'npm run dev' to start development
3. Visit http://localhost:3000 to test the system

🔧 System Features:
✅ GROK 4 AI Integration
✅ Real-time Cryptocurrency Analysis  
✅ Advanced Prediction Engine
✅ Risk Assessment Tools
✅ Portfolio Optimization
✅ Market Sentiment Analysis

📚 Documentation:
- README.md - Quick start guide
- GROK4_ADVANCED_DOCUMENTATION.md - Complete documentation
- .env.example - Environment configuration reference

🆘 Support:
- Check documentation for troubleshooting
- Verify API key configuration
- Ensure all dependencies are installed

Happy coding with GROK 4! 🚀
`);
  }
}

// Run setup if called directly
if (require.main === module) {
  const setup = new GROK4SystemSetup();
  setup.runSetup().catch(console.error);
}

module.exports = GROK4SystemSetup; 