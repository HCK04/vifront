import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FaUserMd, 
  FaCalendarAlt, 
  FaVideo, 
  FaSms, 
  FaBrain, 
  FaEye, 
  FaUsers, 
  FaChartLine, 
  FaStethoscope,
  FaHospital,
  FaPhoneAlt,
  FaEnvelope,
  FaCheck,
  FaArrowRight,
  FaStar,
  FaQuoteLeft,
  FaFileAlt
} from 'react-icons/fa';
import { RxHamburgerMenu } from 'react-icons/rx';

const PractitionerConnect = () => {
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Doctolib-style Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center">
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <img
                  src="/visante.png"
                  alt="Vi-santé logo"
                  className="h-8 w-auto"
                />
                <span className="text-2xl font-bold text-blue-600">
                  Vi-santé
                </span>
              </button>
            </div>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <button
                onClick={() => navigate('/')}
                className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors"
              >
                Accueil
              </button>
              <a href="#features" className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors">
                Fonctionnalités
              </a>
              <a href="#contact" className="text-gray-700 hover:text-blue-600 font-medium text-sm transition-colors">
                Contact
              </a>
            </nav>
            
            {/* Desktop Auth Buttons */}
            <div className="hidden md:flex items-center space-x-3">
              <Link to="/practitioner-connect" className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors">
                Vous êtes un praticien ?
              </Link>
              <Link to="/patient-auth" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg transition-colors">
                Portail Patient
              </Link>
            </div>
            
            {/* Mobile Menu Button */}
            <button
              className="md:hidden flex items-center justify-center p-2 rounded-lg hover:bg-gray-100 transition"
              onClick={() => setNavOpen(!navOpen)}
              aria-label="Ouvrir le menu"
            >
              {navOpen ? (
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <RxHamburgerMenu className="w-6 h-6 text-gray-600" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Rejoignez Vi-santé
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
              La plateforme qui connecte les patients à votre cabinet. Augmentez votre visibilité 
              et recevez des rendez-vous 24h/24, 7j/7.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/professional-auth" className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-lg transition-colors text-center">
                Rejoindre la plateforme
              </Link>
              <button className="px-8 py-4 border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold rounded-lg text-lg transition-colors">
                Comment ça marche ?
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Vi-santé en chiffres
            </h2>
            <p className="text-xl text-gray-600">
              Accédez à la plateforme santé n°1 au Maroc
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { number: "10,000+", label: "Professionnels inscrits", icon: <FaUserMd className="h-8 w-8" /> },
              { number: "500,000+", label: "Patients actifs", icon: <FaUsers className="h-8 w-8" /> },
              { number: "1M+", label: "Rendez-vous pris", icon: <FaCalendarAlt className="h-8 w-8" /> },
              { number: "50+", label: "Villes couvertes", icon: <FaHospital className="h-8 w-8" /> }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-blue-100 text-blue-600 p-4 rounded-full">
                    {stat.icon}
                  </div>
                </div>
                <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alternating Content Blocks - Z-Pattern Layout */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Pourquoi rejoindre Vi-santé ?
            </h2>
            <p className="text-xl text-gray-600">
              La plateforme qui connecte patients et praticiens
            </p>
          </div>

          {/* Block 1: Image Left, Content Right */}
          <div className="mb-20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="order-2 lg:order-1">
                <div className="bg-gradient-to-br from-blue-100 to-indigo-200 rounded-2xl p-8 h-80 flex items-center justify-center">
                  <div className="text-center">
                    <FaEye className="h-20 w-20 text-blue-600 mx-auto mb-4" />
                    <div className="text-blue-800 font-semibold">Visibilité maximale</div>
                  </div>
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
                  Augmentez votre patientèle
                </h3>
                <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                  Rejoignez notre plateforme et connectez-vous à des milliers de patients qui recherchent 
                  des consultations médicales. Votre profil sera visible par tous les utilisateurs de Vi-santé.
                </p>
                <ul className="space-y-3">
                  <li className="flex items-center space-x-3">
                    <div className="bg-green-500 rounded-full p-1">
                      <FaCheck className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-gray-700">Accès à notre base de patients</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <div className="bg-green-500 rounded-full p-1">
                      <FaCheck className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-gray-700">Profil professionnel complet</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <div className="bg-green-500 rounded-full p-1">
                      <FaCheck className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-gray-700">Visibilité géographique étendue</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Block 2: Content Left, Image Right */}
          <div className="mb-20 bg-gray-50 py-16 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                <div>
                  <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
                    Réservations automatiques 24h/24
                  </h3>
                  <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                    Les patients paient leur accès à la plateforme et peuvent réserver vos créneaux disponibles 
                    à tout moment. Vous bénéficiez de tarifs réduits pour attirer plus de patients 
                    tout en gardant une clientèle régulière.
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-blue-600 mb-1">+150%</div>
                      <div className="text-sm text-gray-600">Nouveaux patients</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <div className="text-2xl font-bold text-green-600 mb-1">-60%</div>
                      <div className="text-sm text-gray-600">Appels téléphoniques</div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="bg-gradient-to-br from-green-100 to-emerald-200 rounded-2xl p-8 h-80 flex items-center justify-center">
                    <div className="text-center">
                      <FaCalendarAlt className="h-20 w-20 text-green-600 mx-auto mb-4" />
                      <div className="text-green-800 font-semibold">Réservation 24/7</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Block 3: Image Left, Content Right */}
          <div className="mb-20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="order-2 lg:order-1">
                <div className="bg-gradient-to-br from-purple-100 to-pink-200 rounded-2xl p-8 h-80 flex items-center justify-center">
                  <div className="text-center">
                    <FaUsers className="h-20 w-20 text-purple-600 mx-auto mb-4" />
                    <div className="text-purple-800 font-semibold">Connexion Patients</div>
                  </div>
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
                  Connectez-vous à plus de patients
                </h3>
                <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                  Notre plateforme vous met en relation avec des patients qui recherchent des consultations. 
                  Ils paient leur accès et peuvent réserver directement vos créneaux disponibles.
                </p>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <FaUsers className="h-5 w-5 text-purple-600 mt-1" />
                    <div>
                      <div className="font-semibold text-gray-900">Base de patients active</div>
                      <div className="text-gray-600 text-sm">Accès à des milliers d'utilisateurs recherchant des consultations</div>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <FaStethoscope className="h-5 w-5 text-purple-600 mt-1" />
                    <div>
                      <div className="font-semibold text-gray-900">Réservations directes</div>
                      <div className="text-gray-600 text-sm">Les patients réservent et paient directement sur la plateforme</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Block 4: Content Left, Image Right */}
          <div className="mb-20 bg-gray-50 py-16 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                <div>
                  <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
                    Confirmations et rappels automatiques
                  </h3>
                  <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                    Afin de réduire les rendez-vous non honorés, Vi-santé envoie systématiquement aux patients 
                    ayant pris rendez-vous un SMS de confirmation et des rappels personnalisés.
                  </p>
                  <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-500">
                    <div className="flex items-center space-x-3 mb-3">
                      <FaSms className="h-5 w-5 text-blue-600" />
                      <span className="font-semibold text-gray-900">Réduction des absences</span>
                    </div>
                    <p className="text-gray-600 text-sm">
                      Jusqu'à 40% de réduction des rendez-vous manqués grâce à nos rappels intelligents
                    </p>
                  </div>
                </div>
                <div>
                  <div className="bg-gradient-to-br from-yellow-100 to-orange-200 rounded-2xl p-8 h-80 flex items-center justify-center">
                    <div className="text-center">
                      <FaSms className="h-20 w-20 text-orange-600 mx-auto mb-4" />
                      <div className="text-orange-800 font-semibold">Rappels SMS</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Tools Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Un outil adapté à vos besoins
            </h2>
            <p className="text-xl text-gray-600">
              Bénéficiez de fonctionnalités avancées
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 md:p-12">
            <div className="text-center mb-12">
              <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                Vi-santé Connect+
              </h3>
              <p className="text-lg text-gray-600 mb-8">
                Les fonctionnalités
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 max-w-2xl mx-auto">
              {[
                "Profil personnalisable",
                "Visibilité en ligne",
                "Réservations 24h/24",
                "Rappels email automatiques",
                "Interface simple",
                "Tarifs réduits"
              ].map((feature, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <div className="bg-green-500 rounded-full p-1">
                    <FaCheck className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-gray-800 font-medium">{feature}</span>
                </div>
              ))}
            </div>

            <div className="text-center">
              <Link
                to="/auth?register=doctor"
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors inline-flex items-center"
              >
                Je m'abonne
                <FaArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Ils sont les ambassadeurs de Vi-santé
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                name: "Dr. Amina Benali",
                specialty: "Cardiologue",
                quote: "Vi-santé a révolutionné ma pratique. Je gagne un temps précieux et mes patients apprécient la facilité de prise de rendez-vous.",
                rating: 5
              },
              {
                name: "Dr. Omar Alami",
                specialty: "Pédiatre",
                quote: "L'agenda intelligent et les rappels automatiques ont considérablement réduit mes rendez-vous manqués.",
                rating: 5
              },
              {
                name: "Dr. Fatima Zahra",
                specialty: "Gynécologue",
                quote: "La téléconsultation m'a permis de suivre mes patientes même pendant le confinement. Un outil indispensable.",
                rating: 5
              }
            ].map((testimonial, index) => (
              <div key={index} className="bg-white p-8 rounded-xl shadow-lg">
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <FaStar key={i} className="h-5 w-5 text-yellow-400" />
                  ))}
                </div>
                <div className="mb-6">
                  <FaQuoteLeft className="h-6 w-6 text-blue-600 mb-4" />
                  <p className="text-gray-600 italic leading-relaxed">
                    "{testimonial.quote}"
                  </p>
                </div>
                <div className="border-t pt-4">
                  <div className="font-semibold text-gray-900">{testimonial.name}</div>
                  <div className="text-blue-600 text-sm">{testimonial.specialty}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Prêt à rejoindre Vi-santé ?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Rejoignez des milliers de professionnels qui font confiance à Vi-santé pour développer leur pratique.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/auth?register=doctor"
              className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 rounded-lg font-semibold text-lg transition-colors inline-flex items-center justify-center"
            >
              Commencer gratuitement
              <FaArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <a
              href="#contact"
              className="border-2 border-white text-white hover:bg-white hover:text-blue-600 px-8 py-4 rounded-lg font-semibold text-lg transition-colors"
            >
              Nous contacter
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img src="/visante.png" alt="Vi-santé logo" className="h-8 w-auto" />
                <span className="text-2xl font-bold">Vi-santé</span>
              </div>
              <p className="text-gray-400">
                La plateforme santé n°1 au Maroc pour les professionnels et les patients.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Produits</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Vi-santé Connect+</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Vi-santé Clinics</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Téléconsultation</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Centre d'aide</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Formation</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Contact</h3>
              <div className="space-y-2 text-gray-400">
                <div className="flex items-center space-x-2">
                  <FaPhoneAlt className="h-4 w-4" />
                  <span>+212 5XX XX XX XX</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaEnvelope className="h-4 w-4" />
                  <span>contact@vi-sante.ma</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 Vi-santé. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PractitionerConnect;
