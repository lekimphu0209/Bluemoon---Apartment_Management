package com.qlcc.controller;

import com.qlcc.enums.ApartmentStatus;
import com.qlcc.enums.BillStatus;
import com.qlcc.enums.ResidentStatus;
import com.qlcc.repository.ApartmentRepository;
import com.qlcc.repository.FeeRecordRepository;
import com.qlcc.repository.ResidentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * F-TQ-01: 4 the so lieu tong quan.
 * So lieu khop voi trang Thu phi (unpaidAmount/paidAmount = tong theo status).
 */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final FeeRecordRepository feeRecordRepository;

    public DashboardController(ApartmentRepository apartmentRepository,
                               ResidentRepository residentRepository,
                               FeeRecordRepository feeRecordRepository) {
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.feeRecordRepository = feeRecordRepository;
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> summary() {
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("apartmentCount", apartmentRepository.count());
        d.put("residentCount", residentRepository.countByStatusNot(ResidentStatus.MOVED_OUT));
        d.put("unpaidAmount", feeRecordRepository.sumAmountByStatus(BillStatus.UNPAID));
        d.put("paidAmount", feeRecordRepository.sumAmountByStatus(BillStatus.PAID));
        d.put("occupiedCount", apartmentRepository.findByStatusIn(
                java.util.List.of(ApartmentStatus.OCCUPIED)).size());
        return ResponseEntity.ok(d);
    }

    /** Thong ke tong hop cho dashboard: ty le lap day, ty le thu, doanh thu theo ky, top khoan thu. */
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        Map<String, Object> d = new LinkedHashMap<>();

        long aptCount = apartmentRepository.count();
        long occupied = apartmentRepository.findByStatusIn(
                java.util.List.of(ApartmentStatus.OCCUPIED)).size();
        long residentCount = residentRepository.countByStatusNot(ResidentStatus.MOVED_OUT);

        d.put("apartmentCount", aptCount);
        d.put("occupiedCount", occupied);
        d.put("occupancyRate", aptCount == 0 ? 0 : Math.round(occupied * 1000.0 / aptCount) / 10.0);
        d.put("residentCount", residentCount);
        d.put("avgResidentsPerApt", occupied == 0 ? 0 : Math.round(residentCount * 10.0 / occupied) / 10.0);

        // Doanh thu theo ky + trang thai
        Map<String, Map<String, Object>> byPeriod = new LinkedHashMap<>();
        for (Object[] row : feeRecordRepository.revenueByPeriodAndStatus()) {
            String period = (String) row[0];
            BillStatus status = (BillStatus) row[1];
            long count = ((Number) row[2]).longValue();
            java.math.BigDecimal amount = (java.math.BigDecimal) row[3];
            Map<String, Object> p = byPeriod.computeIfAbsent(period, k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("period", k);
                m.put("paidCount", 0L); m.put("unpaidCount", 0L);
                m.put("paidAmount", java.math.BigDecimal.ZERO);
                m.put("unpaidAmount", java.math.BigDecimal.ZERO);
                return m;
            });
            if (status == BillStatus.PAID) {
                p.put("paidCount", ((Number) p.get("paidCount")).longValue() + count);
                p.put("paidAmount", ((java.math.BigDecimal) p.get("paidAmount")).add(amount));
            } else {
                p.put("unpaidCount", ((Number) p.get("unpaidCount")).longValue() + count);
                p.put("unpaidAmount", ((java.math.BigDecimal) p.get("unpaidAmount")).add(amount));
            }
        }
        d.put("revenueByPeriod", new java.util.ArrayList<>(byPeriod.values()));

        // Tong theo trang thai
        long paidCount = 0, unpaidCount = 0;
        java.math.BigDecimal paidAmt = java.math.BigDecimal.ZERO, unpaidAmt = java.math.BigDecimal.ZERO;
        for (Object[] row : feeRecordRepository.totalsByStatus()) {
            BillStatus status = (BillStatus) row[0];
            long count = ((Number) row[1]).longValue();
            java.math.BigDecimal amount = (java.math.BigDecimal) row[2];
            if (status == BillStatus.PAID) { paidCount = count; paidAmt = amount; }
            else { unpaidCount = count; unpaidAmt = amount; }
        }
        java.math.BigDecimal totalAmt = paidAmt.add(unpaidAmt);
        d.put("paidCount", paidCount);
        d.put("unpaidCount", unpaidCount);
        d.put("paidAmount", paidAmt);
        d.put("unpaidAmount", unpaidAmt);
        d.put("totalAmount", totalAmt);
        d.put("collectionRate", totalAmt.signum() == 0 ? 0 :
                Math.round(paidAmt.doubleValue() * 1000.0 / totalAmt.doubleValue()) / 10.0);

        // Top khoan thu theo so tien da thu
        java.util.List<Map<String, Object>> top = new java.util.ArrayList<>();
        for (Object[] row : feeRecordRepository.topFeeTypesByAmount(BillStatus.PAID)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("name", row[0]);
            m.put("type", row[1]);
            m.put("count", ((Number) row[2]).longValue());
            m.put("amount", row[3]);
            top.add(m);
        }
        d.put("topFeeTypes", top);

        return ResponseEntity.ok(d);
    }
}
