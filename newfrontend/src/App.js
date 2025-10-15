import React, { useState } from 'react';
import Landing from './pages/landing';
import Login from './pages/login';
import SignUp from './pages/signup';
import Profile from './pages/profile';
import Subscription from './pages/subscription';
import DoctorPortal from './pages/doctorPortal';

const App = () => {
  const [currentPage, setCurrentPage] = useState('landing');
  const [userData, setUserData] = useState(null);
  const [isDoctorLogin, setIsDoctorLogin] = useState(false);

  const navigateToLanding = () => {
    setCurrentPage('landing');
    setIsDoctorLogin(false);
  };

  const navigateToLogin = (type = 'user') => {
    setCurrentPage('login');
    setIsDoctorLogin(type === 'doctor');
  };

  const navigateToSignup = () => {
    setCurrentPage('signup');
    setIsDoctorLogin(false);
  };

  const navigateToProfile = (user) => {
    setUserData(user);
    setCurrentPage(user.isDoctor ? 'doctorPortal' : 'profile');
  };
  
  const navigateToSubscription = () => {
    setCurrentPage('subscription');
  };
  
  const navigateToDoctorPortal = () => {
    setCurrentPage('doctorPortal');
  };

  const handleLogout = () => {
    setUserData(null);
    setCurrentPage('landing');
    setIsDoctorLogin(false);
  };

  // Render the appropriate component based on currentPage
  const renderPage = () => {
    switch (currentPage) {
      case 'login':
        return <Login 
          onBackToLanding={navigateToLanding} 
          onGoToSignup={navigateToSignup}
          onLoginSuccess={navigateToProfile}
          isDoctor={isDoctorLogin}
        />;
      case 'signup':
        return <SignUp 
          onBackToLanding={navigateToLanding} 
          onGoToLogin={navigateToLogin}
          onGoToProfile={navigateToProfile}
        />;
      case 'profile':
        return <Profile 
          user={userData} 
          onLogout={handleLogout}
          onNavigateToSubscription={navigateToSubscription}
        />;
      case 'subscription':
        return <Subscription
          onBackToProfile={() => setCurrentPage(userData?.isDoctor ? 'doctorPortal' : 'profile')}
        />;
      case 'doctorPortal':
        return <DoctorPortal
          user={userData}
          onLogout={handleLogout}
        />;
      default:
        return <Landing 
          onLogin={navigateToLogin} 
          onSignup={navigateToSignup} 
          onGetStarted={navigateToSignup}
        />;
    }
  };

  return (
    <div className="app">
      {renderPage()}
    </div>
  );
};

export default App;
