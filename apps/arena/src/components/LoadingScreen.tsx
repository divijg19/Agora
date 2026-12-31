export function LoadingScreen({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="absolute inset-0 z-100 grid items-center overflow-y-auto bg-arena-bg p-6 text-center">
      <div>
        <p className="text-4xl italic tracking-widest text-arena-text">AGORA</p>
        <p
          role={retry ? "alert" : "status"}
          className="mt-5 text-xl uppercase tracking-widest"
        >
          {message}
        </p>
        {retry ? (
          <button
            type="button"
            className="mt-6 bg-white text-black px-8 py-3"
            onClick={retry}
          >
            RETRY
          </button>
        ) : (
          <div className="mt-6 h-1 bg-arena-blue motion-safe:animate-pulse" />
        )}
      </div>
    </div>
  );
}
