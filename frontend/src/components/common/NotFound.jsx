import { Link } from 'react-router-dom';
import { useTheme } from './themeContext';

export default function NotFound() {
  const { theme } = useTheme(); // If you want to use theme
  
  return (
    <div className={`flex min-h-screen flex-col items-center justify-center ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-md p-8 text-center">
        <h1 className="mb-4 text-5xl font-bold">404</h1>
        <h2 className="mb-6 text-2xl font-semibold">Page Not Found</h2>
        <p className="mb-8">
          The page youre looking for doesnt exist or has been moved.
        </p>
        <Link 
          to="/" 
          className={`rounded-lg px-6 py-3 font-medium ${theme === 'dark' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'} text-white transition-colors`}
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}