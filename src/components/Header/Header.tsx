/**
 * Header.tsx
 * Main header component with user info, settings, and view toggle.
 */
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, LogOut, Bell } from 'lucide-react';
import Toggle from '../../template components/components/ui/Toggle';
import NotificationsDropdown from './NotificationsDropdown';

interface HeaderProps {
  userEmail?: string;
  employeeId?: string;
}

const Header: React.FC<HeaderProps> = ({
  userEmail = 'laxman.narayanan@fractalhive.com',
  employeeId = 'FH240002'
}) => {
  const navigate = useNavigate();
  const [isManager, setIsManager] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsButtonRef = useRef<HTMLButtonElement>(null);

  const handleSettingsClick = () => {
    navigate('/settings');
  };

  const handleLogout = () => {
    // Add logout logic here
    if (confirm('Are you sure you want to logout?')) {
      // Clear user session, redirect to login, etc.
      navigate('/login');
    }
  };

  return (
    <header className="sticky top-0 h-16 flex items-center justify-between px-6 border-b border-gray-200 bg-white transition-all duration-300 ease-in-out z-20">
      {/* Left section - Employee ID and Email */}
      <div className="flex items-center space-x-2">
        <span className="text-sm text-gray-600">{employeeId}</span>
        <span className="text-gray-400">|</span>
        <span className="text-sm text-gray-600">{userEmail}</span>
      </div>
      
      {/* Center section - Welcome text */}
      <div className="flex-1 flex justify-center">
        <span className="text-sm font-semibold text-gray-800">Welcome, Laxman Narayanan</span>
      </div>
      
      {/* Right section - Manager View toggle and action buttons */}
      <div className="flex items-center space-x-6">
        <Toggle
          label="Manager View"
          enabled={isManager}
          onChange={setIsManager}
        />
        <div className="flex items-center space-x-4">
          {/* Settings Button */}
          <button 
            onClick={handleSettingsClick}
            className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
          
          {/* Notifications Button with Dropdown */}
          <div className="relative">
            <button 
              ref={notificationsButtonRef}
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {/* Notification Badge */}
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                3
              </span>
            </button>
            
            <NotificationsDropdown
              isOpen={notificationsOpen}
              onClose={() => setNotificationsOpen(false)}
              triggerRef={notificationsButtonRef}
            />
          </div>
          
          {/* Logout Button */}
          <button 
            onClick={handleLogout}
            className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header; 