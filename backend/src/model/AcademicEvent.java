package model;

import java.sql.Date;
import java.sql.Timestamp;

/**
 * AcademicEvent Model - Represents calendar events affecting stationery demand.
 * (e.g. Examinations, Reopening periods, Project submission weeks).
 */
public class AcademicEvent {
    private int eventId;
    private String eventName;
    private String eventType;
    private Date startDate;
    private Date endDate;
    private double demandMultiplier = 1.0;
    private String description;
    private Timestamp createdAt;

    public AcademicEvent() {}

    public AcademicEvent(int eventId, String eventName, String eventType, Date startDate, Date endDate, double demandMultiplier, String description) {
        this.eventId = eventId;
        this.eventName = eventName;
        this.eventType = eventType;
        this.startDate = startDate;
        this.endDate = endDate;
        this.demandMultiplier = demandMultiplier;
        this.description = description;
    }

    public int getEventId() { return eventId; }
    public void setEventId(int eventId) { this.eventId = eventId; }

    public String getEventName() { return eventName; }
    public void setEventName(String eventName) { this.eventName = eventName; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public Date getStartDate() { return startDate; }
    public void setStartDate(Date startDate) { this.startDate = startDate; }

    public Date getEndDate() { return endDate; }
    public void setEndDate(Date endDate) { this.endDate = endDate; }

    public double getDemandMultiplier() { return demandMultiplier; }
    public void setDemandMultiplier(double demandMultiplier) { this.demandMultiplier = demandMultiplier; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }
}
