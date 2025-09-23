# Image Compression Application

## Overview

This is a full-stack web application for compressing images with advanced configuration options. The application allows users to upload multiple images, apply various compression settings, and download the optimized results. It features a React frontend with TypeScript, an Express.js backend, and uses PostgreSQL with Drizzle ORM for data persistence. The application is designed to handle batch image processing with real-time progress tracking and compression statistics.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- **COMPLETED: Full-Stack Stripe Subscription System** - Premium plan ($9.99/month) with unlimited compressions, complete billing management, and subscription sync functionality
- Enhanced Google AdSense integration with robust initialization, proper sizing, and graceful fallbacks for development
- Fixed critical database constraint violation in user authentication (email uniqueness handling) 
- Implemented comprehensive subscription sync functionality for development environments when webhooks don't reach local servers
- Resolved authentication flow issues with enhanced error handling and debugging
- Verified complete subscription system with Free/Premium tier enforcement and usage limits

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for build tooling
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: Custom component library built on Radix UI primitives with shadcn/ui styling
- **Styling**: Tailwind CSS with CSS variables for theming support
- **State Management**: React Query (TanStack Query) for server state management and local React state for UI interactions
- **Image Processing**: Client-side compression using Canvas API and @jsquash/jpeg for advanced JPEG encoding

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Database Connection**: Neon Database serverless connection with connection pooling
- **Session Management**: Browser localStorage for session tracking across page refreshes
- **Storage Pattern**: Interface-based storage abstraction with in-memory implementation for development

### Data Storage Solutions
- **Primary Database**: PostgreSQL via Neon Database serverless
- **Schema Management**: Drizzle Kit for migrations and schema synchronization
- **Session Storage**: Browser localStorage for client-side session persistence
- **File Storage**: Client-side blob storage for compressed images (no server-side file storage)

### API Design
- **REST Endpoints**: RESTful API structure for compression jobs and user settings
- **Data Validation**: Zod schemas for request/response validation and type safety
- **Error Handling**: Centralized error handling middleware with structured error responses
- **Logging**: Request/response logging with performance metrics

### Development and Build
- **Development Server**: Vite dev server with HMR and Express API proxy
- **Build Process**: Vite for frontend bundling, esbuild for backend compilation
- **TypeScript Configuration**: Shared types between frontend and backend via shared directory
- **Path Aliases**: Configured path mapping for clean imports across the application

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL database hosting with WebSocket connections
- **Drizzle ORM**: Type-safe database operations with automatic schema validation

### UI and Styling
- **Radix UI**: Headless UI component primitives for accessibility and behavior
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Shadcn/ui**: Pre-built component library with consistent design tokens

### Image Processing
- **@jsquash/jpeg**: Advanced JPEG compression with progressive and Huffman optimization
- **Canvas API**: Browser-native image manipulation and format conversion
- **React Dropzone**: File drag-and-drop functionality with validation

### Development Tools
- **Vite**: Frontend build tool with hot module replacement
- **esbuild**: Fast JavaScript bundler for backend compilation
- **Replit Plugins**: Development environment integration for cartographer and error overlays

### External Fonts and Assets
- **Google Fonts**: Custom font loading for typography (Architects Daughter, DM Sans, Fira Code, Geist Mono)
- **Font Awesome**: Icon library for UI elements and visual indicators