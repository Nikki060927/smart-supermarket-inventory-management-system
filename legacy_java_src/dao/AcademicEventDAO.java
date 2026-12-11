package dao;

import model.AcademicEvent;
import util.DBConnection;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 * AcademicEventDAO - Database access for academic events
 */
public class AcademicEventDAO {

    public List<AcademicEvent> getAll() throws SQLException {
        List<AcademicEvent> list = new ArrayList<>();
        String sql = "SELECT * FROM academic_events ORDER BY start_date ASC";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                list.add(mapResultSet(rs));
            }
        }
        return list;
    }

    public List<AcademicEvent> getActiveEvents(Date date) throws SQLException {
        List<AcademicEvent> list = new ArrayList<>();
        String sql = "SELECT * FROM academic_events WHERE ? BETWEEN start_date AND end_date ORDER BY demand_multiplier DESC";

        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setDate(1, date);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapResultSet(rs));
                }
            }
        }
        return list;
    }

    public AcademicEvent getById(int id) throws SQLException {
        String sql = "SELECT * FROM academic_events WHERE event_id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapResultSet(rs);
                }
            }
        }
        return null;
    }

    public AcademicEvent insert(AcademicEvent event) throws SQLException {
        String sql = "INSERT INTO academic_events (event_name, event_type, start_date, end_date, demand_multiplier, description) VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {

            ps.setString(1, event.getEventName());
            ps.setString(2, event.getEventType());
            ps.setDate(3, event.getStartDate());
            ps.setDate(4, event.getEndDate());
            ps.setDouble(5, event.getDemandMultiplier());
            ps.setString(6, event.getDescription());

            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    event.setEventId(keys.getInt(1));
                }
            }
        }
        return event;
    }

    public boolean delete(int id) throws SQLException {
        String sql = "DELETE FROM academic_events WHERE event_id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    private AcademicEvent mapResultSet(ResultSet rs) throws SQLException {
        AcademicEvent e = new AcademicEvent();
        e.setEventId(rs.getInt("event_id"));
        e.setEventName(rs.getString("event_name"));
        e.setEventType(rs.getString("event_type"));
        e.setStartDate(rs.getDate("start_date"));
        e.setEndDate(rs.getDate("end_date"));
        e.setDemandMultiplier(rs.getDouble("demand_multiplier"));
        e.setDescription(rs.getString("description"));
        e.setCreatedAt(rs.getTimestamp("created_at"));
        return e;
    }
}
