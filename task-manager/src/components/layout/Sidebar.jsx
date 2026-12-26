
import './Sidebar.css'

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
