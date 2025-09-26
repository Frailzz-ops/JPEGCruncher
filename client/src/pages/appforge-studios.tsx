import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileImage } from "lucide-react";

export default function AppForgeStudios() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
      {/* Header */}
      <header className="bg-blue-600 text-white p-6 shadow-lg">
        <h1 className="text-3xl font-bold" data-testid="appforge-title">AppForge Studios</h1>
        <p className="text-lg" data-testid="appforge-subtitle">Home of the J-Peg Cruncher App</p>
      </header>

      {/* Main Content */}
      <main className="p-6 max-w-3xl mx-auto">
        <section className="my-8">
          <h2 className="text-2xl font-bold mb-4" data-testid="welcome-title">Welcome to J-Peg Cruncher</h2>
          <p className="mb-4" data-testid="welcome-description">
            J-Peg Cruncher is your go-to tool for compressing and optimizing JPEG images quickly and easily.
          </p>
        </section>

        {/* Contact Form */}
        <section id="contact" className="p-6 bg-gray-100 rounded-xl shadow-lg">
          <h2 className="text-2xl font-bold mb-4" data-testid="contact-title">Contact Us</h2>
          <form className="space-y-4" data-testid="contact-form">
            <input 
              type="text" 
              name="name" 
              placeholder="Your Name" 
              required
              className="w-full p-2 border rounded-lg"
              data-testid="input-name"
            />
            
            <input 
              type="email" 
              name="email" 
              placeholder="Your Email" 
              required
              className="w-full p-2 border rounded-lg"
              data-testid="input-email"
            />
            
            <textarea 
              name="message" 
              placeholder="Your Message" 
              required
              className="w-full p-2 border rounded-lg"
              data-testid="textarea-message"
            />
            
            <Button 
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              data-testid="button-submit"
            >
              Send Message
            </Button>
          </form>
        </section>
      </main>

      {/* Floating Button */}
      <div className="fixed bottom-6 right-6">
        <Button
          onClick={() => window.location.href = '/'}
          className="bg-green-500 text-white px-6 py-3 rounded-full shadow-lg hover:bg-green-600"
          data-testid="button-try-app"
        >
          <FileImage className="w-4 h-4 mr-2" />
          🚀 Try J-Peg Cruncher
        </Button>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white p-6 mt-12 text-center" data-testid="footer">
        <p>&copy; 2025 AppForge Studios. All rights reserved.</p>
      </footer>
    </div>
  );
}