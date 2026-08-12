import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Award, BookOpen, Users, Compass, Shield, ArrowRight, Zap, Target } from 'lucide-react'

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0)

  const testimonials = [
    {
      quote: "The faculty support and placement guidance helped me build confidence and secure a strong career path.",
      author: "Rahul Sharma",
      course: "BCA",
      image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80"
    },
    {
      quote: "The campus environment, workshops, and practical exposure made learning more valuable and career-oriented.",
      author: "Ananya Verma",
      course: "BSc IT",
      image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80"
    },
    {
      quote: "I appreciated the modern teaching approach, digital resources, and the encouragement to participate in innovation events.",
      author: "Karan Mehta",
      course: "BSc CA & IT",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80"
    }
  ]

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % testimonials.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  const stats = [
    { number: '5000+', label: 'Students Enrolled', icon: Users },
    { number: '200+', label: 'Expert Faculty', icon: Award },
    { number: '95%', label: 'Placement Success', icon: Target },
    { number: '50+', label: 'Recruiting Partners', icon: Compass }
  ]

  const features = [
    { title: "Experienced Faculty", desc: "Learn from highly qualified educators and mentors with academic and industry experience.", icon: Users },
    { title: "Smart Classrooms", desc: "Technology-enabled learning spaces that encourage interaction, collaboration, and blended learning.", icon: Zap },
    { title: "Placement Support", desc: "Dedicated training, mock interviews, resume mentoring, and placement assistance for every student.", icon: Award },
    { title: "Industry Exposure", desc: "Get practical insights through workshops, guest lectures, internships, and project engagements.", icon: Compass },
    { title: "Hostel Facility", desc: "Safe and comfortable hostel infrastructure designed to support a balanced academic lifestyle.", icon: Shield },
    { title: "Digital Learning", desc: "Access modern academic resources, online support systems, and blended learning opportunities.", icon: BookOpen }
  ]

  const courses = [
    { name: "BCA", duration: "3 Years", desc: "A career-focused undergraduate program covering programming, software development, databases, and computer applications.", icon: "💻" },
    { name: "BSc IT", duration: "3 Years", desc: "Develop strong knowledge in networking, information systems, software tools, data management, and secure computing.", icon: "🌐" },
    { name: "BSc CA & IT", duration: "3 Years", desc: "An integrated technology program focused on computer applications, modern systems, development workflows, and IT practices.", icon: "⚙️" },
    { name: "AI & ML", duration: "3 Years", desc: "A future-focused program covering artificial intelligence, machine learning, data science, and intelligent systems development.", icon: "🤖" }
  ]

  const gallery = [
    { title: "Campus Environment", img: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=600&auto=format&fit=crop&q=80" },
    { title: "Academic Block", img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS-x7_rkgKXdE_GFfJZfOogvdX1thhp_0vaxmPxNqxT6PYev_0YUGOxbQ&s=10", tall: true },
    { title: "Student Community", img: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&auto=format&fit=crop&q=80" },
    { title: "Innovation Space", img: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600&auto=format&fit=crop&q=80", wide: true },
    { title: "Library & Learning", img: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=600&auto=format&fit=crop&q=80" },
    { title: "Events & Activities", img: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=600&auto=format&fit=crop&q=80" }
  ]

  return (
    <div className="space-y-24">
      {/* Hero Section */}
      <section className="relative py-12 md:py-20 flex flex-col items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.08),transparent_70%)] -z-10"></div>
        
        <div className="text-center max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-top-6 duration-700">
          <div className="inline-flex items-center space-x-2 bg-blue-500/10 border border-blue-500/20 px-4 py-1.5 rounded-full text-blue-400 text-xs font-semibold">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping"></span>
            <span>Leading Excellence in Higher Education</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            BITS Pilani University
          </h1>

          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
            Empowering Future Innovators Through Excellence in Education, Research and Technology.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/admission"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all transform hover:-translate-y-0.5"
            >
              Apply Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#courses"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 hover:border-slate-700 transition-all font-semibold text-center"
            >
              Explore Courses
            </a>
          </div>
        </div>
      </section>

      {/* Impact Stats Grid */}
      <section className="py-10 border-y border-slate-900/60 bg-slate-900/10 rounded-3xl p-8 backdrop-blur-sm">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((s, idx) => {
            const Icon = s.icon
            return (
              <div key={idx} className="flex flex-col items-center justify-center text-center space-y-2 p-4 rounded-2xl hover:bg-slate-900/40 transition-colors">
                <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400 mb-1">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-3xl font-extrabold text-white tracking-tight">{s.number}</h3>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">{s.label}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Features Grid */}
      <section className="space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Why Choose Us</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">A Premium Learning Experience Built For Modern Students</h2>
          <p className="text-slate-400">Our campus ecosystem is designed to support academic growth, innovation, and career acceleration.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, idx) => {
            const Icon = f.icon
            return (
              <div key={idx} className="p-6 bg-slate-900/40 border border-slate-900 hover:border-slate-800/80 rounded-2xl flex flex-col space-y-4 hover:bg-slate-900/70 transition-all duration-300 group">
                <div className="w-10 h-10 rounded-xl bg-blue-900/20 text-blue-400 border border-blue-950 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base">{f.title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Courses Section */}
      <section id="courses" className="space-y-12 scroll-mt-24">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Our Programs</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">Degrees Designed For Technology Careers</h2>
          <p className="text-slate-400">Choose from industry-relevant programs that build strong foundations in computing, software, and AI.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {courses.map((c, idx) => (
            <div key={idx} className="p-6 bg-slate-900/40 border border-slate-900 rounded-2xl flex flex-col justify-between hover:bg-slate-900/80 hover:border-slate-800 transition-all duration-300">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-3xl">{c.icon}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-semibold">{c.duration}</span>
                </div>
                <h3 className="text-xl font-bold text-white">{c.name}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{c.desc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-900">
                <Link
                  to="/admission"
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 hover:text-white border border-slate-800 hover:border-blue-500 text-slate-200 transition-all text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  Apply Now
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
<div className="mt-12 rounded-3xl border border-blue-700 bg-gradient-to-r from-slate-900 to-blue-950 p-8">

    <h2 className="text-3xl font-bold text-white">
        Still Not Sure Which Course to Choose?
    </h2>

    <p className="text-slate-300 mt-3">
        Explore our AI-powered Career Recommendation Quiz.
        Answer a few questions and we'll recommend the most suitable course based on your interests and skills.
    </p>

    <div className="flex gap-4 mt-6">
        <Link
            to="/ml-quiz"
            className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl font-semibold text-white"
        >
            Take Career Quiz →
        </Link>

        <Link
            to="/admission"
            className="border border-slate-600 px-6 py-3 rounded-xl"
        >
            Apply Now
        </Link>
    </div>
</div>
      {/* Campus Gallery */}
      <section className="space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Campus Life</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">Explore Our Modern Campus Environment</h2>
          <p className="text-slate-400">A vibrant, high-tech campus designed for learning, collaboration, culture, and innovation.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {gallery.map((g, idx) => (
            <div
              key={idx}
              className={`relative group overflow-hidden rounded-2xl bg-slate-900 border border-slate-900 hover:border-slate-800 transition-all duration-500 h-64 ${
                g.wide ? 'md:col-span-2' : ''
              } ${
                g.tall ? 'lg:row-span-2 lg:h-[528px]' : ''
              }`}
            >
              <img
                src={g.img}
                alt={g.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent flex items-end p-6 opacity-80 group-hover:opacity-100 transition-opacity duration-300">
                <div className="space-y-1">
                  <h4 className="text-white font-bold text-sm tracking-wide">{g.title}</h4>
                  <span className="text-blue-400 text-[10px] font-semibold uppercase tracking-widest">BITS Pilani</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Placement Highlights */}
      <section className="bg-slate-900/20 border border-slate-900 p-8 md:p-12 rounded-3xl backdrop-blur-sm">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Career Outcomes</span>
            <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">Placements That Reflect Real Excellence</h2>
            <p className="text-slate-400 leading-relaxed text-sm">
              Our dedicated placement cell provides continuous support, training, and internship conversions, shaping career journeys for our students.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-4">
              <div className="bg-slate-900 border border-slate-850 p-4 rounded-2xl text-center">
                <h4 className="text-2xl font-bold text-white">95%</h4>
                <p className="text-[10px] text-slate-500 uppercase font-medium">Placement Rate</p>
              </div>
              <div className="bg-slate-900 border border-slate-850 p-4 rounded-2xl text-center">
                <h4 className="text-2xl font-bold text-white">₹6.5L</h4>
                <p className="text-[10px] text-slate-500 uppercase font-medium">Avg Package</p>
              </div>
              <div className="bg-slate-900 border border-slate-850 p-4 rounded-2xl text-center">
                <h4 className="text-2xl font-bold text-white">₹18L</h4>
                <p className="text-[10px] text-slate-500 uppercase font-medium">Max Package</p>
              </div>
            </div>
          </div>

          <div className="space-y-6 bg-slate-900/60 border border-slate-900 p-6 md:p-8 rounded-2xl">
            <h3 className="font-bold text-white text-sm mb-4">Success Metrics</h3>
            {[
              { label: 'Placement Success', val: '95%', width: 'w-[95%]' },
              { label: 'Internship Conversion', val: '82%', width: 'w-[82%]' },
              { label: 'Industry Readiness', val: '90%', width: 'w-[90%]' }
            ].map((m, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-400">{m.label}</span>
                  <strong className="text-white">{m.val}</strong>
                </div>
                <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                  <div className={`h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full ${m.width}`}></div>
                </div>
              </div>
            ))}

            <div className="pt-6 border-t border-slate-950">
              <span className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider block mb-3">Top Recruiters</span>
              <div className="grid grid-cols-3 gap-3 text-center text-xs font-bold text-slate-400">
                {['Infosys', 'TCS', 'Wipro', 'Accenture', 'HCL', 'Tech M'].map((r) => (
                  <div key={r} className="py-2 bg-slate-950 border border-slate-900 rounded-lg">{r}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Slider */}
      <section className="space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Testimonials</span>
          <h2 className="text-3xl font-bold tracking-tight text-white">What Our Students Say</h2>
          <p className="text-slate-400">Read stories from students who experienced academic growth and career transformation.</p>
        </div>

        <div className="max-w-4xl mx-auto bg-slate-900/30 border border-slate-900 rounded-3xl p-8 relative overflow-hidden backdrop-blur-sm min-h-64 flex items-center">
          <div className="w-full flex flex-col md:flex-row items-center gap-8 animate-in fade-in duration-300">
            <img
              src={testimonials[activeSlide].image}
              alt={testimonials[activeSlide].author}
              className="w-20 h-20 rounded-full border-2 border-blue-500/40 object-cover shadow-lg"
            />
            <div className="space-y-4 text-center md:text-left flex-1">
              <p className="text-slate-350 italic text-sm md:text-base leading-relaxed">
                "{testimonials[activeSlide].quote}"
              </p>
              <div>
                <h4 className="font-bold text-white text-sm">{testimonials[activeSlide].author}</h4>
                <span className="text-xs text-blue-400">{testimonials[activeSlide].course} Alumni</span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-4 right-4 flex space-x-2">
            {testimonials.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
                  activeSlide === idx ? 'bg-blue-500 scale-125' : 'bg-slate-700 hover:bg-slate-650'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Admissions Open CTA */}
      <section className="bg-gradient-to-r from-blue-600/10 to-indigo-600/10 border border-blue-500/25 rounded-3xl p-8 md:p-12">
        <div className="flex flex-col lg:flex-row justify-between items-center gap-8">
          <div className="space-y-3 max-w-2xl text-center lg:text-left">
            <span className="text-blue-400 text-xs font-semibold uppercase tracking-wider block">Admissions Open 2026</span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Start Your Academic Journey With BITS Pilani Today</h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Take the next step towards a future built on education excellence, research innovation, and placement opportunities.
            </p>
          </div>
          <div className="flex gap-4 w-full lg:w-auto shrink-0 justify-center">
            <Link
              to="/admission"
              className="px-6 py-3 bg-white text-slate-900 hover:bg-slate-100 rounded-xl font-bold text-xs shadow-lg transition-colors cursor-pointer"
            >
              Apply Online
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 bg-slate-900 border border-slate-800 text-white hover:bg-slate-850 rounded-xl font-bold text-xs transition-colors cursor-pointer"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
