import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }) {
  const [themeMode, setThemeMode] = useState('light'); // 'light', 'dark'
  const [typography, setTypography] = useState('sans'); // 'sans', 'serif', 'mono'
  const [borderRadius, setBorderRadius] = useState('md'); // 'none', 'xs', 'sm', 'md', 'lg'

  // Apply dark mode class to html element
  useEffect(() => {
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [themeMode]);

  // Apply typography classes to the document body
  useEffect(() => {
    document.body.classList.remove('font-sans', 'font-serif', 'font-mono');
    document.body.classList.add(`font-${typography}`);
  }, [typography]);

  // Apply border radius CSS variable to the document root
  useEffect(() => {
    const root = document.documentElement;
    let radiusValue = '0.5rem'; // default md (8px)
    switch (borderRadius) {
      case 'none': radiusValue = '0px'; break;
      case 'xs': radiusValue = '0.125rem'; break; // 2px
      case 'sm': radiusValue = '0.25rem'; break;  // 4px
      case 'md': radiusValue = '0.5rem'; break;   // 8px
      case 'lg': radiusValue = '1rem'; break;     // 16px
    }
    root.style.setProperty('--card-radius', radiusValue);
    
    // Derived radius for buttons (slightly smaller)
    let buttonRadius = '0.375rem'; // default md (6px)
    switch (borderRadius) {
      case 'none': buttonRadius = '0px'; break;
      case 'xs': buttonRadius = '0.125rem'; break; // 2px
      case 'sm': buttonRadius = '0.25rem'; break;  // 4px
      case 'md': buttonRadius = '0.375rem'; break; // 6px
      case 'lg': buttonRadius = '0.75rem'; break;  // 12px
    }
    root.style.setProperty('--button-radius', buttonRadius);
  }, [borderRadius]);

  return (
    <ThemeContext.Provider value={{ themeMode, setThemeMode, typography, setTypography, borderRadius, setBorderRadius }}>
      {children}
    </ThemeContext.Provider>
  );
}
