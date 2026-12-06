import type { ActivePage } from '../types';

interface FooterProps {
  onNavigate: (page: ActivePage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <p className="font-editorial text-2xl font-semibold tracking-[0.06em] text-[#111111] mb-3">
            STYLEHUB
          </p>
          <p className="text-xs leading-relaxed text-[#52525B] max-w-xs">
            Contemporary apparel house specializing in architectural tailoring, natural fibres, and artisanal heritage textiles across Men, Women, and Kids.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-3">Departments</p>
          <ul className="space-y-2 text-xs">
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'catalog', filters: { department: 'Men' } })} className="hover:text-[#111111] cursor-pointer">
                Men’s Collection
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'catalog', filters: { department: 'Women' } })} className="hover:text-[#111111] cursor-pointer">
                Women’s Atelier
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'catalog', filters: { department: 'Kids' } })} className="hover:text-[#111111] cursor-pointer">
                Kids’ Essentials
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'catalog', filters: { tag: 'offer' } })} className="hover:text-[#111111] cursor-pointer">
                Seasonal Offers
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-3">Client Care</p>
          <ul className="space-y-2 text-xs">
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'account' })} className="hover:text-[#111111] cursor-pointer">
                Track Your Order
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'wishlist' })} className="hover:text-[#111111] cursor-pointer">
                Saved Wishlist
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate({ name: 'admin' })} className="hover:text-[#111111] cursor-pointer">
                Store Admin Portal
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-3">Contact & Studios</p>
          <ul className="space-y-2 text-xs">
            <li>concierge@stylehub-atelier.com</li>
            <li>+1 (212) 555-0194 · Mon–Sat</li>
            <li>48 Mercer Street, New York · London · Mumbai</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E4E4E7] px-4 sm:px-8 py-4 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#71717A]">
        <p>© {new Date().getFullYear()} STYLEHUB Apparel. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <span>Instagram</span>
          <span>Pinterest</span>
          <span>LinkedIn</span>
        </div>
      </div>
    </footer>
  );
}
