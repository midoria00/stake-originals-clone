import { Outlet } from 'react-router-dom'
import './sports.css'

export default function SportsLayout() {
    return (
        <div className="sports-shell">
            <div className="sports-main">
                <Outlet />
            </div>
        </div>
    )
}
