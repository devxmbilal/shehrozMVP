import Link from 'next/link';
import {
  Briefcase,
  Users,
  Brain,
  FileText,
  BarChart2,
  Shield,
  Check,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-lg border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Briefcase className="w-8 h-8 text-blue-500" />
            <span className="text-2xl font-bold gradient-text">SAHROS</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="#features" className="text-slate-300 hover:text-white transition-colors">
              Features
            </Link>
            <Link href="#pricing" className="text-slate-300 hover:text-white transition-colors">
              Pricing
            </Link>
            <Link href="/login" className="btn btn-ghost">
              Login
            </Link>
            <Link href="/register" className="btn btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 rounded-full px-4 py-2 mb-6">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-blue-400">AI-Powered Recruitment Platform</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Hire Smarter with
            <span className="gradient-text"> AI Intelligence</span>
          </h1>
          <p className="text-xl text-slate-400 max-w-3xl mx-auto mb-8">
            SAHROS automates your entire recruitment pipeline - from AI-powered job descriptions
            to smart candidate screening and interview management. Save 60% of your hiring time.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/register" className="btn btn-primary text-lg px-8 py-3">
              Start Free Trial
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="#features" className="btn btn-ghost text-lg px-8 py-3">
              Learn More
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto mt-16">
            <div>
              <p className="text-4xl font-bold text-blue-400">60%</p>
              <p className="text-slate-400">Time Saved</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-green-400">95%</p>
              <p className="text-slate-400">Accuracy</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-purple-400">500+</p>
              <p className="text-slate-400">Companies</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Everything You Need to Hire
            </h2>
            <p className="text-xl text-slate-400">
              Powerful features to streamline your entire recruitment process
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="card hover:border-blue-500/50 transition-all group">
              <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center mb-4 group-hover:bg-blue-500/30 transition-all">
                <Brain className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">AI Job Descriptions</h3>
              <p className="text-slate-400">
                Generate SHRM/CIPD compliant job descriptions in seconds.
                Input role parameters and get professional JDs instantly.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="card hover:border-green-500/50 transition-all group">
              <div className="w-12 h-12 rounded-lg bg-green-500/20 flex items-center justify-center mb-4 group-hover:bg-green-500/30 transition-all">
                <FileText className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Smart CV Analysis</h3>
              <p className="text-slate-400">
                AI analyzes CVs against job requirements. Get compatibility scores,
                red flags, and tailored interview questions.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="card hover:border-purple-500/50 transition-all group">
              <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-4 group-hover:bg-purple-500/30 transition-all">
                <Users className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Candidate Pipeline</h3>
              <p className="text-slate-400">
                Visual pipeline view of all candidates. Track progress from
                sourcing to selection with drag-and-drop simplicity.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="card hover:border-yellow-500/50 transition-all group">
              <div className="w-12 h-12 rounded-lg bg-yellow-500/20 flex items-center justify-center mb-4 group-hover:bg-yellow-500/30 transition-all">
                <BarChart2 className="w-6 h-6 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Interview Workspace</h3>
              <p className="text-slate-400">
                Structured interview panels with AI-generated questions.
                Score candidates and take notes in real-time.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="card hover:border-red-500/50 transition-all group">
              <div className="w-12 h-12 rounded-lg bg-red-500/20 flex items-center justify-center mb-4 group-hover:bg-red-500/30 transition-all">
                <Shield className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Role-Based Access</h3>
              <p className="text-slate-400">
                4-tier role system: Super Admin, Admin, HR, and User.
                Complete control over who sees what.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="card hover:border-cyan-500/50 transition-all group">
              <div className="w-12 h-12 rounded-lg bg-cyan-500/20 flex items-center justify-center mb-4 group-hover:bg-cyan-500/30 transition-all">
                <Sparkles className="w-6 h-6 text-cyan-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">AI Assistant</h3>
              <p className="text-slate-400">
                Built-in AI chatbot for guidance. Get help with recruitment
                questions and platform usage anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-xl text-slate-400">
              Choose the plan that fits your hiring needs
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Starter Plan */}
            <div className="card border-slate-600 hover:border-slate-500 transition-all">
              <h3 className="text-xl font-semibold text-white mb-2">Starter</h3>
              <p className="text-slate-400 mb-4">For small teams</p>
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">$49</span>
                <span className="text-slate-400">/month</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Up to 5 active jobs
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  50 CV analyses/month
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  3 team members
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Email support
                </li>
              </ul>
              <Link href="/register" className="btn btn-secondary w-full justify-center">
                Get Started
              </Link>
            </div>

            {/* Professional Plan */}
            <div className="card border-blue-500 bg-gradient-to-b from-blue-500/10 to-transparent relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-500 text-white text-sm px-3 py-1 rounded-full">
                Most Popular
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Professional</h3>
              <p className="text-slate-400 mb-4">For growing companies</p>
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">$149</span>
                <span className="text-slate-400">/month</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Unlimited active jobs
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  300 CV analyses/month
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  10 team members
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Priority support
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Custom branding
                </li>
              </ul>
              <Link href="/register" className="btn btn-primary w-full justify-center">
                Get Started
              </Link>
            </div>

            {/* Enterprise Plan */}
            <div className="card border-slate-600 hover:border-slate-500 transition-all">
              <h3 className="text-xl font-semibold text-white mb-2">Enterprise</h3>
              <p className="text-slate-400 mb-4">For large organizations</p>
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">Custom</span>
              </div>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Unlimited everything
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Dedicated server
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  Unlimited team members
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  24/7 phone support
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <Check className="w-5 h-5 text-green-400" />
                  SLA guarantee
                </li>
              </ul>
              <Link href="/register" className="btn btn-secondary w-full justify-center">
                Contact Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-r from-blue-600/20 to-purple-600/20">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Transform Your Hiring?
          </h2>
          <p className="text-xl text-slate-400 mb-8">
            Join 500+ companies already using SAHROS to hire smarter and faster.
          </p>
          <Link href="/register" className="btn btn-primary text-lg px-8 py-3">
            Start Your Free Trial
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-blue-500" />
            <span className="text-xl font-bold text-white">SAHROS</span>
          </div>
          <p className="text-slate-400">
            © 2026 SAHROS. Strategic AI-Human Resource Operations System.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/login" className="text-slate-400 hover:text-white transition-colors">
              Login
            </Link>
            <Link href="/register" className="text-slate-400 hover:text-white transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
