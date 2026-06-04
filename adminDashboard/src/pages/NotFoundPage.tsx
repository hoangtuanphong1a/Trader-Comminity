import { Link } from "react-router-dom";
import { Home, Search } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="relative grid min-h-screen place-items-center bg-ink-950 px-5 py-24">
      <div className="pointer-events-none absolute inset-0 bg-radial-gold opacity-60" aria-hidden="true" />
      <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative w-full max-w-md text-center">
        <p className="kicker mb-4">Lỗi 404</p>
        <div className="font-display text-8xl font-semibold leading-none tracking-tightest text-gold-gradient sm:text-9xl">
          404
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold tracking-tightest text-cream sm:text-3xl">
          Không tìm thấy trang
        </h1>
        <p className="mt-3 text-sand">
          Trang bạn tìm không tồn tại hoặc đã được di chuyển.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/admin" className="btn-gold inline-flex items-center gap-2">
            <Home className="h-4 w-4" />
            <span>Về Dashboard</span>
          </Link>
          <Link to="/admin/courses" className="btn-outline inline-flex items-center gap-2">
            <Search className="h-4 w-4" />
            <span>Quản lý khóa học</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
