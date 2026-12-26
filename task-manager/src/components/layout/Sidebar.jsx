
import './Sidebar.css'

const navIcons = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></>,
    today: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/></>,
    upcoming: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h3m4 0h3"/></>,
    inbox: <><path d="M4 5h16l2 10v5H2v-5l2-10Z"/><path d="M2 15h6l2 3h4l2-3h6"/></>,
    tasks: <><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></>,
    projects: <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>
}

function Sidebar({ activePage, onNavigate, onLogout, busy }) {
    const menuItems = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'today', label: 'Today' },
        { id: 'upcoming', label: 'Upcoming' },
        { id: 'inbox', label: 'Inbox' },
        { id: 'tasks', label: 'My Tasks' },
        { id: 'projects', label: 'Projects' }
    ]

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <h2>Task Manager</h2>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        className={`sidebar-link ${activePage === item.id ? 'active' : ''
                            }`}
                        aria-current={activePage === item.id ? 'page' : undefined}
                        onClick={() => onNavigate(item.id)}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" aria-hidden="true" focusable="false">{navIcons[item.id]}</svg>
                        {item.label}
                    </button>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <button className="sidebar-logout" disabled={busy} onClick={onLogout}>
                    Logout
                </button>
            </div>
        </aside>
    )
}

export default Sidebar
