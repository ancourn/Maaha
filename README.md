# Maaha - Employee Well-being and Productivity Platform

A comprehensive Next.js-based platform for monitoring and improving employee well-being, productivity, and work-life balance through advanced analytics and AI-powered insights.

## 🌟 Features

### Core Platform Features
- **Modern Web Interface**: Built with Next.js 15, TypeScript, and Tailwind CSS
- **Responsive Design**: Mobile-first approach with shadcn/ui components
- **Real-time Communication**: WebSocket support for live updates
- **Database Integration**: Prisma ORM with SQLite for efficient data management
- **Authentication**: NextAuth.js for secure user management
- **State Management**: Zustand for client state and TanStack Query for server state

### Employee Well-being Analytics
- **Burnout Scoring**: AI-powered analysis to identify potential burnout risks
- **Productivity Tracking**: Monitor work patterns and productivity metrics
- **Well-being Insights**: Personalized recommendations for improving work-life balance
- **Team Analytics**: Aggregate insights for team leaders and managers
- **Opt-out Support**: Privacy-conscious design with user consent management

### Technical Capabilities
- **API Integration**: RESTful API with comprehensive endpoint coverage
- **Real-time Updates**: Socket.io for live data synchronization
- **Rate Limiting**: Built-in rate limiting for API protection
- **Testing Suite**: Comprehensive Jest testing with 27+ test cases
- **Containerization**: Docker support for easy deployment
- **Kubernetes Ready**: Helm charts for production deployment

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ancourn/Maaha.git
   cd Maaha
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up the database**
   ```bash
   # Push the database schema
   npm run db:push
   
   # Generate Prisma client
   npm run db:generate
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
Maaha/
├── src/                          # Next.js application source
│   ├── app/                      # App Router pages
│   │   ├── page.tsx             # Home page
│   │   ├── layout.tsx           # Root layout
│   │   └── api/                 # API routes
│   │       └── health/          # Health check endpoint
│   ├── components/              # React components
│   │   └── ui/                  # shadcn/ui components
│   ├── hooks/                   # Custom React hooks
│   └── lib/                     # Utility libraries
│       ├── db.ts                # Database client
│       ├── socket.ts            # WebSocket configuration
│       └── utils.ts             # Utility functions
├── placework/                   # Core analytics platform
│   ├── core/                    # Core services
│   │   ├── api/                 # REST API service
│   │   ├── tracker/             # Activity tracking service
│   │   └── scorer/              # Burnout scoring service
│   └── infra/                   # Infrastructure
│       └── helm/                # Kubernetes deployment
├── prisma/                      # Database schema
├── db/                          # Database files
├── public/                      # Static assets
└── examples/                    # Example implementations
```

## 🔧 Available Scripts

### Development
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint for code quality checks

### Database
- `npm run db:push` - Push schema changes to database
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Run database migrations
- `npm run db:reset` - Reset database to initial state

## 🗄️ Database Schema

The platform uses Prisma ORM with SQLite, featuring:

### Users
- User management with email and name
- Unique identifiers and timestamps

### Posts
- Content management system
- Author relationships and publishing controls

## 🌐 API Endpoints

### Health Check
- `GET /api/health` - Application health status

### Insights API (placework/core/api)
- `GET /insights/me` - Personal user insights
- `GET /insights/team` - Team analytics and insights
- `POST /insights/opt-out` - User privacy preferences

## 🧪 Testing

The platform includes comprehensive testing with Jest:

### Test Coverage
- **27 test cases** covering all major functionality
- **API endpoint testing** with mock database responses
- **Error handling** and edge case validation
- **User privacy** and opt-out functionality

### Running Tests
```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage
```

### Test Features
- Mock database responses for consistent testing
- Rate limiting validation
- Authentication flow testing
- Error scenario coverage

## 🐳 Deployment

### Docker
```bash
# Build Docker image
docker build -t maaha-platform .

# Run container
docker run -p 3000:3000 maaha-platform
```

### Kubernetes with Helm
```bash
# Deploy to Kubernetes
cd placework/infra/helm/placework
./deploy.sh

# Or using Helm directly
helm install maaha ./placework/infra/helm/placework
```

## 🔒 Security Features

- **Authentication**: NextAuth.js integration
- **Rate Limiting**: API protection against abuse
- **Privacy Controls**: User opt-out functionality
- **Data Encryption**: Secure data handling
- **Input Validation**: Comprehensive input sanitization

## 🎨 UI/UX Features

### Design System
- **shadcn/ui Components**: Modern, accessible UI components
- **Tailwind CSS**: Utility-first styling
- **Responsive Design**: Mobile-first approach
- **Dark Mode**: Theme support with next-themes
- **Accessibility**: WCAG compliant design

### Interactive Elements
- **Loading States**: Skeleton loaders and progress indicators
- **Error Handling**: User-friendly error messages
- **Toast Notifications**: Non-intrusive feedback
- **Animations**: Smooth transitions with Framer Motion

## 📊 Analytics & Monitoring

### Employee Metrics
- **Burnout Risk Assessment**: AI-powered scoring
- **Productivity Analysis**: Work pattern insights
- **Well-being Trends**: Historical data analysis
- **Team Performance**: Aggregate team metrics

### Real-time Features
- **Live Updates**: WebSocket-based real-time data
- **Activity Tracking**: Real-time user activity monitoring
- **Instant Notifications**: Immediate alerts and updates

## 🔧 Configuration

### Environment Variables
Create a `.env.local` file with:
```env
DATABASE_URL="file:./db/custom.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"
```

### Customization
- **Theme**: Customize colors and styling in Tailwind config
- **Components**: Extend shadcn/ui components
- **API**: Add custom endpoints in the API directory
- **Database**: Extend schema in Prisma configuration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Next.js Team**: For the excellent framework
- **shadcn/ui**: For the beautiful component library
- **Prisma**: For the modern ORM
- **Tailwind CSS**: For the utility-first CSS framework

## 📞 Support

For support and questions:
- Create an issue in the GitHub repository
- Check the documentation in the `placework/core/api/` directory
- Review the implementation notes in `placework/core/api/IMPLEMENTATION_SUMMARY.md`

---

Built with ❤️ using Next.js, TypeScript, and modern web technologies.