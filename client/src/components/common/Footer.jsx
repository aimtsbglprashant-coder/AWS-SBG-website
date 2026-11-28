import React from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Award, MapPin, Mail, Phone, ExternalLink, ShieldCheck } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-[#17131F] text-white border-t-[4px] border-[#17131F] mt-24">
      
      {/* Neo-brutalist banner marquee */}
      <div className="bg-[#B7FF26] text-[#17131F] py-2.5 px-4 font-black text-xs sm:text-sm tracking-wider uppercase border-b-[3px] border-[#17131F] overflow-hidden whitespace-nowrap">
        <div className="flex items-center justify-around gap-6">
          <span>⚡ AWS STUDENT BUILDER GROUP</span>
          <span className="hidden sm:inline">★ AIMT LUCKNOW</span>
          <span>⚡ CLOUD COMPUTING & GENAI</span>
          <span className="hidden md:inline">★ VERIFIED E-CERTIFICATES</span>
          <span>⚡ EXTERNAL MEETUP WORKFLOW</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6325E8] border-2 border-white flex items-center justify-center">
                <Cloud className="w-6 h-6 text-[#B7FF26]" />
              </div>
              <span className="font-display font-black text-2xl tracking-tight text-white">
                AWS Student Builder Group <span className="text-[#B7FF26] text-lg font-bold">@ AIMT</span>
              </span>
            </div>
            
            <p className="text-gray-300 text-xs sm:text-sm max-w-md leading-relaxed font-medium">
              A student-led technical community at Ambalika Institute of Management & Technology (AIMT), Lucknow, fostering hands-on practical skills in AWS Cloud, Artificial Intelligence, Serverless, and Cloud Security.
            </p>

            <div className="pt-2 text-xs text-gray-300 space-y-1.5 font-medium">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#FFD329]" />
                <span>Mohanlalganj, Raebareli Road, Lucknow, Uttar Pradesh 226301</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#B7FF26]" />
                <span>aws.sbg@ambalika.co.in</span>
              </div>
            </div>
          </div>

          {/* Quick Links (Strict: No Projects, No Join Us, No Mentors) */}
          <div className="space-y-3">
            <h4 className="font-display font-black text-xs tracking-wider uppercase text-[#B7FF26]">
              Explore Platform
            </h4>
            <ul className="space-y-2 text-xs font-semibold text-gray-300">
              <li><Link to="/" className="hover:text-[#B7FF26]">Home</Link></li>
              <li><Link to="/about" className="hover:text-[#B7FF26]">About Us</Link></li>
              <li><Link to="/events" className="hover:text-[#B7FF26]">Events & Meetups</Link></li>
              <li><Link to="/team" className="hover:text-[#B7FF26]">Institutional Leadership</Link></li>
              <li><Link to="/achievements" className="hover:text-[#B7FF26]">Achievements</Link></li>
              <li><Link to="/gallery" className="hover:text-[#B7FF26]">Event Gallery</Link></li>
              <li><Link to="/certifications" className="hover:text-[#B7FF26]">E-Certifications (CertifyHub)</Link></li>
              <li><Link to="/contact" className="hover:text-[#B7FF26]">Contact Community</Link></li>
            </ul>
          </div>

          {/* Official Disclaimers */}
          <div className="space-y-3">
            <h4 className="font-display font-black text-xs tracking-wider uppercase text-[#FFD329]">
              Institutional Notice
            </h4>
            <p className="text-[11px] text-gray-400 leading-relaxed font-medium">
              This is the official student community platform of the AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow. It is an independent student-led educational chapter and not an official AWS corporate portal.
            </p>
            <div className="pt-2">
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/30 text-white text-[11px] font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#B7FF26]" />
                Organizer Portal
              </Link>
            </div>
          </div>

        </div>

        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>
            © {new Date().getFullYear()} AWS Student Builder Group at AIMT Lucknow. All rights reserved.
          </p>
          <div className="flex items-center gap-2 font-semibold text-gray-300">
            <span>Built with MERN & MongoDB GridFS</span>
            <span className="text-[#B7FF26]">★</span>
            <span>AIMT CSE Department</span>
          </div>
        </div>
      </div>

    </footer>
  );
};

export default Footer;
