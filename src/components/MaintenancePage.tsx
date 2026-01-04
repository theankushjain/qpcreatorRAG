import React, { useState, useEffect } from 'react';
import { RefreshCw, Clock, Mail, ExternalLink } from 'lucide-react';

const MaintenancePage: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState({
    hours: 48,
    minutes: 0,
    seconds: 0
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else {
          return { hours: 0, minutes: 0, seconds: 0 };
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Main Container */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-center text-white">
            <div className="w-20 h-20 mx-auto mb-6 bg-white/20 rounded-full flex items-center justify-center">
              <RefreshCw className="w-10 h-10 animate-spin" />
            </div>
            <h1 className="text-4xl font-bold mb-2">QPCreator</h1>
            <p className="text-blue-100 text-lg">Question Paper Generator</p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Maintenance Message */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-orange-100 rounded-full flex items-center justify-center">
                <Clock className="w-8 h-8 text-orange-600" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                🚧 Under Maintenance
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                We're currently performing scheduled maintenance to improve your experience 
                and bring you enhanced features.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
                <p className="text-blue-800 font-semibold text-lg mb-2">
                  We'll be back online within 48 hours
                </p>
                <p className="text-blue-600">
                  Thank you for your patience while we make improvements!
                </p>
              </div>
            </div>

            {/* Countdown Timer */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl p-6 text-white text-center mb-8">
              <h3 className="text-xl font-semibold mb-4">⏰ Time Remaining</h3>
              <div className="flex justify-center space-x-4">
                <div className="bg-white/20 rounded-xl p-4 min-w-[80px]">
                  <div className="text-3xl font-bold">{timeLeft.hours.toString().padStart(2, '0')}</div>
                  <div className="text-sm opacity-90">Hours</div>
                </div>
                <div className="bg-white/20 rounded-xl p-4 min-w-[80px]">
                  <div className="text-3xl font-bold">{timeLeft.minutes.toString().padStart(2, '0')}</div>
                  <div className="text-sm opacity-90">Minutes</div>
                </div>
                <div className="bg-white/20 rounded-xl p-4 min-w-[80px]">
                  <div className="text-3xl font-bold">{timeLeft.seconds.toString().padStart(2, '0')}</div>
                  <div className="text-sm opacity-90">Seconds</div>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-gray-50 rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4 text-center">
                📞 Need Immediate Assistance?
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-center space-x-3">
                  <Mail className="w-5 h-5 text-blue-600" />
                  <a 
                    href="mailto:support@qpapercreator.com" 
                    className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                  >
                    support@qpapercreator.com
                  </a>
                </div>
                <div className="flex items-center justify-center space-x-3">
                  <ExternalLink className="w-5 h-5 text-blue-600" />
                  <a 
                    href="https://theankushjain.blogspot.com/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                  >
                    theankushjain.blogspot.com
                  </a>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-8 text-center text-gray-500 text-sm">
              <p>Thank you for your patience. We're working hard to bring you the best experience!</p>
              <p className="mt-2">© 2024 QPCreator. All rights reserved.</p>
            </div>
          </div>
        </div>

        {/* Floating Elements */}
        <div className="absolute top-10 left-10 w-20 h-20 bg-blue-200/30 rounded-full blur-xl"></div>
        <div className="absolute bottom-10 right-10 w-32 h-32 bg-purple-200/30 rounded-full blur-xl"></div>
      </div>
    </div>
  );
};

export default MaintenancePage;

