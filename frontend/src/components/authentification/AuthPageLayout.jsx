import { useTheme } from "../common/themeContext";

export default function AuthLayout({ children }) {
  const { toggleTheme } = useTheme();

  return (
    
    <div className="z-1 relative bg-gray-50 p-6 dark:bg-black sm:p-0">
      <div className="relative flex h-screen w-full flex-col justify-center dark:bg-black sm:p-0 lg:flex-row">
        {children}

        <div className="bg-brand-950 relative hidden h-full w-full items-center dark:bg-black lg:grid lg:w-1/2">
            
            
  <video
    className="h-full object-cover"
    src="https://res.cloudinary.com/daxmzsfha/video/upload/v1764344039/BgAuth_zw3ota.mp4"
    autoPlay
    loop
    muted
  ></video>

        </div>

        <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
          <button
            onClick={toggleTheme}
            className="inline-flex h-[70px] w-[70px] items-center justify-center overflow-visible rounded-full bg-[#64FF07] transition-colors hover:bg-[#64FF07]"
          >
            <img
              src="/icons/icon-dark.svg"
              alt="Icône mode sombre"
              className="hidden h-6 w-6 dark:block"
            />
            <img
              src="/icons/icon-light.svg"
              alt="Icône mode clair"
              className="h-6 w-6 dark:hidden"
            />
          </button>
        </div>
      </div>
    </div>
  );
}
