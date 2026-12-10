
import './Sidebar.css'

function Sidebar({ activePage, onNavigate, onLogout }) {
    const menuItems = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'tasks', label: 'My Tasks' },
        { id: 'projects', label: 'Projects' }
    ]

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <h2>Task Manager</h2>
                <p>Stay focused. Get things done.</p>
            </div>

            <nav className="sidebar-nav">
                <p className="sidebar-label">MENU</p>

                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        className={`sidebar-link ${activePage === item.id ? 'active' : ''
                            }`}
                        onClick={() => onNavigate(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <button className="sidebar-logout" onClick={onLogout}>
                    Logout
                </button>
            </div>
        </aside>
    )
}

export default Sidebar
