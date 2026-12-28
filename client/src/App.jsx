import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AppRoutes from './routes/AppRoutes';
import RagChatWidget from './components/common/RagChatWidget';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
        <RagChatWidget />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
