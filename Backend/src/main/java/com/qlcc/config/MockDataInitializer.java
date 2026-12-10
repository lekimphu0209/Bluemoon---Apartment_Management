package com.qlcc.config;

import com.qlcc.entity.*;
import com.qlcc.enums.*;
import com.qlcc.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

/**
 * Seed du lieu mock de test/demo he thong (v2.0).
 *
 * Bat/tat: app.mock-data.enabled (mac dinh true).
 * Idempotent: chi chay khi so luong residents <= 10 ( tuc DB gan nhu trong).
 * Neu muon nap lai tu dau: xoa business data (fee_records, residency_events,
 * vehicles, residents khac admin, fee_types) roi khoi dong lai backend.
 *
 * Du lieu tao ra:
 *  - 8 fee_types chuan (v1: SERVICE/MANAGEMENT/DONATION; v2: PARKING_MOTORBIKE,
 *    PARKING_CAR, ELECTRICITY, WATER, INTERNET)
 *  - ~24 ho dan trong cac can ho A0001.. (bo qua N/A, T101 va can ho da co nguoi)
 *  - vehicles (xe may/o to) cho mot phan can ho
 *  - fee_records 3 ky 2026-09/10/11, hon hop PAID/UNPAID; ky hien tai co
 *    khoan MANUAL (dien/nuoc/internet) chua nhap tien de demo F-TP-09
 *  - residency_events MOVE_IN + vai su kien TEMP_ABSENCE/TEMP_RESIDENCE/MOVE_OUT/INFO_CHANGE
 *  - vai ban ghi dong gop (contribution)
 */
@Component
@Order(2)
public class MockDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MockDataInitializer.class);

    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final FeeRecordRepository feeRecordRepository;
    private final ResidencyEventRepository eventRepository;
    private final VehicleRepository vehicleRepository;
    private final UserRepository userRepository;

    @Value("${app.mock-data.enabled:true}")
    private boolean enabled;

    @Value("${app.admin.username:admin}")
    private String adminUsername;

    private static final String[] HEAD_NAMES = {
        "Nguyễn Văn An", "Trần Thị Bích Ngọc", "Lê Minh Cường", "Phạm Thu Hà",
        "Hoàng Quốc Bảo", "Huỳnh Ngọc Lan", "Phan Đức Thịnh", "Vũ Thanh Mai",
        "Võ Hồng Sơn", "Đặng Thị Kim Oanh", "Bùi Văn Hải", "Đỗ Mỹ Linh",
        "Ngô Tuấn Kiệt", "Dương Thị Thu Trang", "Lý Công Vinh", "Trịnh Ngọc Ánh",
        "Mai Văn Phúc", "Cao Thị Diệu Hằng", "Tô Anh Tuấn", "Hà Thị Bảo Châu",
        "Lâm Minh Trí", "Châu Thị Ngọc Diệp", "Phùng Quốc Huy", "Kiều Thị Thanh Thảo"
    };

    private static final String[] SURNAMES = {
        "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ",
        "Võ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương", "Lý", "Trịnh"
    };
    private static final String[] MALE_MID = {"Văn", "Minh", "Tuấn", "Hùng", "Dũng", "Khoa", "Bảo", "Long", "Sơn", "Hải", "Đức", "Phong", "Nam", "Trung"};
    private static final String[] FEMALE_MID = {"Thị", "Ngọc", "Thu", "Mai", "Hồng", "Thanh", "Kim", "Mỹ", "Diệu", "Bảo", "Anh", "Tuyết", "Hà", "Vy"};
    private static final String[] GIVEN_M = {"An", "Bình", "Cường", "Dũng", "Giang", "Hải", "Hùng", "Khang", "Long", "Minh", "Nam", "Phúc", "Quân", "Sơn", "Thắng", "Tuấn", "Vinh", "Đạt"};
    private static final String[] GIVEN_F = {"Anh", "Chi", "Dung", "Hà", "Hạnh", "Lan", "Linh", "Mai", "Nga", "Ngọc", "Oanh", "Phương", "Quỳnh", "Thảo", "Trang", "Tuyết", "Vy", "Yến"};

    private static final String[] PERIODS = {"2026-09", "2026-10", "2026-11"};

    public MockDataInitializer(ApartmentRepository apartmentRepository,
                               ResidentRepository residentRepository,
                               FeeTypeRepository feeTypeRepository,
                               FeeRecordRepository feeRecordRepository,
                               ResidencyEventRepository eventRepository,
                               VehicleRepository vehicleRepository,
                               UserRepository userRepository) {
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.feeRecordRepository = feeRecordRepository;
        this.eventRepository = eventRepository;
        this.vehicleRepository = vehicleRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) {
            log.info("[MockData] app.mock-data.enabled=false -> bo qua seed.");
            return;
        }
        if (residentRepository.count() > 10) {
            log.info("[MockData] Da co {} residents -> bo qua seed (idempotent).", residentRepository.count());
            return;
        }

        User admin = userRepository.findByName(adminUsername);
        if (admin == null) {
            log.warn("[MockData] Khong tim thay user '{}' -> bo qua seed.", adminUsername);
            return;
        }

        log.info("[MockData] Bat dau seed du lieu mock...");
        Map<String, FeeType> feeTypes = seedFeeTypes();
        List<Apartment> apartments = pickApartments();
        List<Resident> residents = seedResidents(apartments, admin);
        seedVehicles(apartments, residents);
        seedFeeRecords(apartments, residents, feeTypes, admin);
        seedContributions(apartments, feeTypes.get("Quỹ từ thiện"), admin);
        syncApartmentStatuses();
        log.info("[MockData] Hoan tat: {} fee_types, {} residents, {} apartments co nguoi.",
                feeTypeRepository.count(), residentRepository.count(),
                apartments.stream().filter(a -> a.getStatus() == ApartmentStatus.OCCUPIED).count());
    }

    // ---------- Fee types ----------
    private Map<String, FeeType> seedFeeTypes() {
        Map<String, FeeType> map = new LinkedHashMap<>();
        map.put("Phí quản lý", upsertFeeType("Phí quản lý", FeeTypeType.MANAGEMENT, 7000));
        map.put("Phí dịch vụ", upsertFeeType("Phí dịch vụ", FeeTypeType.SERVICE, 6000));
        map.put("Phí gửi xe máy", upsertFeeType("Phí gửi xe máy", FeeTypeType.PARKING_MOTORBIKE, 70000));
        map.put("Phí gửi ô tô", upsertFeeType("Phí gửi ô tô", FeeTypeType.PARKING_CAR, 1200000));
        map.put("Tiền điện", upsertFeeType("Tiền điện", FeeTypeType.ELECTRICITY, null));
        map.put("Tiền nước", upsertFeeType("Tiền nước", FeeTypeType.WATER, null));
        map.put("Phí internet", upsertFeeType("Phí internet", FeeTypeType.INTERNET, null));

        // Khoan dong gop: tinh khoan rieng (VOLUNTARY + ngay ap dung)
        FeeType donation = feeTypeRepository.findByName("Quỹ từ thiện").orElseGet(() -> {
            FeeType f = new FeeType();
            f.setName("Quỹ từ thiện");
            f.setType(FeeTypeType.DONATION);
            f.setCalcMethod(FeeCalcMethod.VOLUNTARY);
            f.setMandatory(false);
            f.setSuggestedAmount(new BigDecimal("500000"));
            f.setStartDate(LocalDate.of(2026, 1, 1));
            f.setEndDate(LocalDate.of(2026, 12, 31));
            f.setStatus(FeeTypeStatus.ACTIVE);
            f.setDescription("Quỹ hỗ trợ các hoạt động cộng đồng trong chung cư.");
            return feeTypeRepository.save(f);
        });
        map.put("Quỹ từ thiện", donation);
        return map;
    }

    private FeeType upsertFeeType(String name, FeeTypeType type, Integer rate) {
        return feeTypeRepository.findByName(name).orElseGet(() -> {
            FeeType f = new FeeType();
            f.setName(name);
            f.setType(type);
            f.setCalcMethod(switch (type) {
                case SERVICE, MANAGEMENT -> FeeCalcMethod.PER_AREA;
                case PARKING_MOTORBIKE, PARKING_CAR -> FeeCalcMethod.PER_VEHICLE;
                case ELECTRICITY, WATER, INTERNET -> FeeCalcMethod.MANUAL_PER_APARTMENT;
                case DONATION -> FeeCalcMethod.VOLUNTARY;
            });
            f.setRate(rate != null ? BigDecimal.valueOf(rate) : null);
            f.setMandatory(true);
            f.setStatus(FeeTypeStatus.ACTIVE);
            return feeTypeRepository.save(f);
        });
    }

    // ---------- Apartments ----------
    private List<Apartment> pickApartments() {
        List<Apartment> all = apartmentRepository.findAll().stream()
                .filter(a -> !"N/A".equals(a.getApartmentNumber()))
                .filter(a -> residentRepository.countActiveByApartment(a.getId()) == 0)
                .sorted(Comparator.comparing(Apartment::getApartmentNumber))
                .collect(Collectors.toList());
        // Uu tien can ho that (A####), bo qua can ho test (T###) o cuoi
        all.sort(Comparator.comparing((Apartment a) -> a.getApartmentNumber().startsWith("T"))
                .thenComparing(Apartment::getApartmentNumber));
        return all.stream().limit(HEAD_NAMES.length).collect(Collectors.toList());
    }

    // ---------- Residents + MOVE_IN events ----------
    private List<Resident> seedResidents(List<Apartment> apartments, User admin) {
        List<Resident> created = new ArrayList<>();
        Random rnd = new Random(42);
        AtomicInteger cccdSeq = new AtomicInteger(10000001);
        Set<String> usedNames = new HashSet<>();

        for (int i = 0; i < apartments.size(); i++) {
            Apartment apt = apartments.get(i);
            String headName = HEAD_NAMES[i];
            usedNames.add(headName.toLowerCase());

            // So thanh vien: 1 chu ho + 0-3 thanh vien
            int extra = switch (i % 4) {
                case 0 -> 2;  // ho 3 nguoi
                case 1 -> 1;  // ho 2 nguoi
                case 2 -> 3;  // ho 4 nguoi
                default -> 1; // ho 2 nguoi
            };
            if (i % 7 == 6) extra = 0; // vai can ho chi co chu ho

            List<Resident> household = new ArrayList<>();
            Resident head = buildResident(headName, Relationship.HEAD, birthYear(1972, 1990, rnd),
                    i % 2 == 0 ? "Nam" : "Nữ", apt, cccdSeq, rnd, usedNames);
            household.add(head);

            for (int m = 0; m < extra; m++) {
                Relationship rel = m == 0 ? Relationship.SPOUSE
                        : (m == 1 ? Relationship.CHILD : (m == 2 ? Relationship.PARENT : Relationship.OTHER));
                String name = uniqueName(rel, usedNames, rnd);
                int by = switch (rel) {
                    case SPOUSE -> birthYear(1974, 1992, rnd);
                    case CHILD -> birthYear(2006, 2019, rnd);
                    case PARENT -> birthYear(1942, 1965, rnd);
                    default -> birthYear(1980, 2000, rnd);
                };
                household.add(buildResident(name, rel, by, rnd.nextBoolean() ? "Nam" : "Nữ",
                        apt, cccdSeq, rnd, usedNames));
            }

            // Mot ho chuyen di het (can ho -> EMPTY): household index 20
            boolean movedOut = (i == 20);
            LocalDate moveInDate = LocalDate.of(2024 + (i % 3), 1 + (i % 12), 1 + (i % 27));

            for (Resident r : household) {
                r = residentRepository.save(r);
                created.add(r);
                addEvent(r, apt, ResidencyEventType.MOVE_IN, moveInDate, null, null, null,
                        "Chuyển vào ở", admin);
                if (movedOut) {
                    r.setStatus(ResidentStatus.MOVED_OUT);
                    residentRepository.save(r);
                    addEvent(r, apt, ResidencyEventType.MOVE_OUT, LocalDate.of(2026, 8, 15),
                            null, null, "Về quê", "Chuyển đi khỏi chung cư", admin);
                }
            }

            // Su kien dac biet cho vai ca nhan (status cu tru)
            if (!movedOut && household.size() > 1) {
                Resident special = household.get(1);
                if (i % 9 == 3) {
                    special.setStatus(ResidentStatus.TEMP_ABSENCE);
                    residentRepository.save(special);
                    addEvent(special, apt, ResidencyEventType.TEMP_ABSENCE, LocalDate.of(2026, 11, 2),
                            LocalDate.of(2026, 11, 2), LocalDate.of(2026, 11, 20), null, null, admin);
                } else if (i % 9 == 6) {
                    special.setStatus(ResidentStatus.TEMP_RESIDENCE);
                    residentRepository.save(special);
                    addEvent(special, apt, ResidencyEventType.TEMP_RESIDENCE, LocalDate.of(2026, 10, 18),
                            LocalDate.of(2026, 10, 18), LocalDate.of(2026, 11, 10), null, null, admin);
                } else if (i % 11 == 5) {
                    addEvent(special, apt, ResidencyEventType.INFO_CHANGE, LocalDate.of(2026, 10, 5),
                            null, null, null, "Cập nhật số điện thoại mới", admin);
                }
            }
        }
        return created;
    }

    private Resident buildResident(String name, Relationship rel, int birthYear, String gender,
                                   Apartment apt, AtomicInteger cccdSeq, Random rnd, Set<String> usedNames) {
        Resident r = new Resident();
        r.setFullName(name);
        r.setRelationship(rel);
        r.setGender(gender);
        r.setBirthDate(LocalDate.of(birthYear, 1 + rnd.nextInt(12), 1 + rnd.nextInt(28)));
        r.setIdCard("0011" + String.format("%08d", cccdSeq.getAndIncrement()));
        r.setPhone("09" + String.format("%08d", 10000000 + rnd.nextInt(89999999)));
        if (rnd.nextInt(4) == 0) {
            String slug = name.toLowerCase().replaceAll("[^a-z]", "");
            if (slug.length() > 8) slug = slug.substring(0, 8);
            if (slug.isEmpty()) slug = "nd";
            r.setEmail(slug + cccdSeq.get() + "@gmail.com");
        }
        r.setApartment(apt);
        r.setStatus(ResidentStatus.LIVING);
        return r;
    }

    private String uniqueName(Relationship rel, Set<String> used, Random rnd) {
        for (int tries = 0; tries < 50; tries++) {
            boolean male = rel == Relationship.HEAD || rel == Relationship.SPOUSE
                    ? rnd.nextBoolean() : rnd.nextInt(3) != 0;
            String surname = SURNAMES[rnd.nextInt(SURNAMES.length)];
            String mid = male ? MALE_MID[rnd.nextInt(MALE_MID.length)]
                    : FEMALE_MID[rnd.nextInt(FEMALE_MID.length)];
            String given = male ? GIVEN_M[rnd.nextInt(GIVEN_M.length)]
                    : GIVEN_F[rnd.nextInt(GIVEN_F.length)];
            String name = surname + " " + mid + " " + given;
            if (used.add(name.toLowerCase())) return name;
        }
        return "Người dân " + used.size();
    }

    private int birthYear(int min, int max, Random rnd) {
        return min + rnd.nextInt(max - min + 1);
    }

    private void addEvent(Resident r, Apartment apt, ResidencyEventType type, LocalDate eventDate,
                          LocalDate from, LocalDate to, String destination, String note, User admin) {
        ResidencyEvent e = new ResidencyEvent();
        e.setResident(r);
        e.setApartment(apt);
        e.setType(type);
        e.setEventDate(eventDate);
        e.setFromDate(from);
        e.setToDate(to);
        e.setDestination(destination);
        e.setNote(note);
        e.setCreatedBy(admin);
        eventRepository.save(e);
    }

    // ---------- Vehicles ----------
    private void seedVehicles(List<Apartment> apartments, List<Resident> residents) {
        Random rnd = new Random(7);
        Map<Long, List<Resident>> byApt = residents.stream()
                .filter(r -> r.getStatus() != ResidentStatus.MOVED_OUT)
                .collect(Collectors.groupingBy(r -> r.getApartment().getId()));
        int seq = 1;
        for (Apartment apt : apartments) {
            if (!byApt.containsKey(apt.getId())) continue; // can ho da chuyen di het
            int bikes = rnd.nextInt(10) < 6 ? 1 + rnd.nextInt(2) : 0;
            boolean car = rnd.nextInt(10) < 3;
            for (int b = 0; b < bikes; b++) {
                Vehicle v = new Vehicle();
                v.setApartment(apt);
                v.setType(VehicleType.MOTORBIKE);
                v.setPlate(String.format("29A%d-%05d", 1 + rnd.nextInt(9), seq++));
                v.setStatus(VehicleStatus.ACTIVE);
                vehicleRepository.save(v);
            }
            if (car) {
                Vehicle v = new Vehicle();
                v.setApartment(apt);
                v.setType(VehicleType.CAR);
                v.setPlate(String.format("30H-%03d.%02d", 100 + rnd.nextInt(900), rnd.nextInt(100)));
                v.setStatus(VehicleStatus.ACTIVE);
                vehicleRepository.save(v);
            }
        }
    }

    // ---------- Fee records ----------
    private void seedFeeRecords(List<Apartment> apartments, List<Resident> residents,
                                Map<String, FeeType> feeTypes, User admin) {
        Random rnd = new Random(11);
        // Cac can ho co nguoi (OCCUPIED) = can ho co resident khong MOVED_OUT
        Set<Long> occupiedIds = residents.stream()
                .filter(r -> r.getStatus() != ResidentStatus.MOVED_OUT)
                .map(r -> r.getApartment().getId())
                .collect(Collectors.toSet());

        Map<Long, List<Vehicle>> vehiclesByApt = vehicleRepository.findAll().stream()
                .collect(Collectors.groupingBy(v -> v.getApartment().getId()));

        for (Apartment apt : apartmentRepository.findAll()) {
            if ("N/A".equals(apt.getApartmentNumber()) || !occupiedIds.contains(apt.getId())) continue;

            for (String period : PERIODS) {
                int year = Integer.parseInt(period.substring(0, 4));
                int month = Integer.parseInt(period.substring(5, 7));
                boolean currentPeriod = period.equals("2026-11");

                // --- PER_AREA: quan ly + dich vu ---
                createRecord(apt, feeTypes.get("Phí quản lý"), period,
                        BigDecimal.valueOf(7000).multiply(BigDecimal.valueOf(apt.getArea()))
                                .setScale(0, java.math.RoundingMode.HALF_UP),
                        paidProb(currentPeriod, 0.80, rnd), year, month, admin, rnd);
                createRecord(apt, feeTypes.get("Phí dịch vụ"), period,
                        BigDecimal.valueOf(6000).multiply(BigDecimal.valueOf(apt.getArea()))
                                .setScale(0, java.math.RoundingMode.HALF_UP),
                        paidProb(currentPeriod, 0.75, rnd), year, month, admin, rnd);

                // --- PER_VEHICLE: chi tao khi co xe ---
                List<Vehicle> vehs = vehiclesByApt.getOrDefault(apt.getId(), List.of());
                long bikes = vehs.stream().filter(v -> v.getType() == VehicleType.MOTORBIKE
                        && v.getStatus() == VehicleStatus.ACTIVE).count();
                long cars = vehs.stream().filter(v -> v.getType() == VehicleType.CAR
                        && v.getStatus() == VehicleStatus.ACTIVE).count();
                if (bikes > 0) {
                    createRecord(apt, feeTypes.get("Phí gửi xe máy"), period,
                            BigDecimal.valueOf(70000 * bikes),
                            paidProb(currentPeriod, 0.85, rnd), year, month, admin, rnd);
                }
                if (cars > 0) {
                    createRecord(apt, feeTypes.get("Phí gửi ô tô"), period,
                            BigDecimal.valueOf(1200000L * cars),
                            paidProb(currentPeriod, 0.85, rnd), year, month, admin, rnd);
                }

                // --- MANUAL_PER_APARTMENT: dien/nuoc/internet ---
                // Ky hien tai: ~50% chua nhap tien (amount=null) de demo F-TP-09
                boolean enterAmount = !currentPeriod || rnd.nextBoolean();
                createManualRecord(apt, feeTypes.get("Tiền điện"), period,
                        enterAmount ? randomAmount(250_000, 1_200_000, rnd) : null,
                        paidProb(currentPeriod, 0.70, rnd), year, month, admin, rnd);
                createManualRecord(apt, feeTypes.get("Tiền nước"), period,
                        enterAmount ? randomAmount(60_000, 180_000, rnd) : null,
                        paidProb(currentPeriod, 0.70, rnd), year, month, admin, rnd);
                createManualRecord(apt, feeTypes.get("Phí internet"), period,
                        enterAmount ? BigDecimal.valueOf(299_000) : null,
                        paidProb(currentPeriod, 0.75, rnd), year, month, admin, rnd);
            }
        }
    }

    private boolean paidProb(boolean currentPeriod, double pastProb, Random rnd) {
        // Ky qua: ~75-85% da thu; ky hien tai: ~30-40% da thu
        return currentPeriod ? rnd.nextDouble() < 0.35 : rnd.nextDouble() < pastProb;
    }

    private BigDecimal randomAmount(long min, long max, Random rnd) {
        return BigDecimal.valueOf(min + rnd.nextInt((int) (max - min)));
    }

    private void createRecord(Apartment apt, FeeType ft, String period, BigDecimal amount,
                              boolean paid, int year, int month, User admin, Random rnd) {
        if (feeRecordRepository.existsByApartment_IdAndFeeType_IdAndPeriod(apt.getId(), ft.getId(), period)) {
            return;
        }
        FeeRecord fr = new FeeRecord();
        fr.setApartment(apt);
        fr.setFeeType(ft);
        fr.setPeriod(period);
        fr.setAmount(amount);
        fr.setContribution(false);
        if (paid && amount != null) {
            fr.setStatus(BillStatus.PAID);
            fr.setPaidDate(paidDate(year, month, rnd));
            fr.setCollectedBy(admin);
        } else {
            fr.setStatus(BillStatus.UNPAID);
        }
        feeRecordRepository.save(fr);
    }

    private void createManualRecord(Apartment apt, FeeType ft, String period, BigDecimal amount,
                                    boolean paid, int year, int month, User admin, Random rnd) {
        if (feeRecordRepository.existsByApartment_IdAndFeeType_IdAndPeriod(apt.getId(), ft.getId(), period)) {
            return;
        }
        FeeRecord fr = new FeeRecord();
        fr.setApartment(apt);
        fr.setFeeType(ft);
        fr.setPeriod(period);
        fr.setAmount(amount);
        fr.setContribution(false);
        if (paid && amount != null) {
            fr.setStatus(BillStatus.PAID);
            fr.setPaidDate(paidDate(year, month, rnd));
            fr.setCollectedBy(admin);
        } else {
            fr.setStatus(BillStatus.UNPAID);
        }
        feeRecordRepository.save(fr);
    }

    private LocalDate paidDate(int year, int month, Random rnd) {
        // Ngay thu: trong ky hoac som ky sau, khong qua hom nay
        LocalDate base = LocalDate.of(year, month, 1).plusDays(rnd.nextInt(28));
        LocalDate candidate = rnd.nextBoolean() ? base : base.plusDays(1 + rnd.nextInt(10));
        LocalDate today = LocalDate.now();
        return candidate.isAfter(today) ? today : candidate;
    }

    // ---------- Contributions ----------
    private void seedContributions(List<Apartment> apartments, FeeType donation, User admin) {
        if (donation == null) return;
        Random rnd = new Random(23);
        List<Apartment> occupied = apartments.stream()
                .filter(a -> residentRepository.countActiveByApartment(a.getId()) > 0)
                .collect(Collectors.toList());
        if (occupied.isEmpty()) return;
        long[] amounts = {100_000, 200_000, 300_000, 500_000, 1_000_000, 2_000_000};
        for (int i = 0; i < 15; i++) {
            Apartment apt = occupied.get(rnd.nextInt(occupied.size()));
            LocalDate paid = LocalDate.of(2026, 9 + rnd.nextInt(3), 1 + rnd.nextInt(27));
            if (paid.isAfter(LocalDate.now())) paid = LocalDate.now();
            FeeRecord fr = new FeeRecord();
            fr.setApartment(apt);
            fr.setFeeType(donation);
            fr.setPeriod(String.format("%04d-%02d", paid.getYear(), paid.getMonthValue()));
            fr.setAmount(BigDecimal.valueOf(amounts[rnd.nextInt(amounts.length)]));
            fr.setStatus(BillStatus.PAID);
            fr.setContribution(true);
            fr.setPaidDate(paid);
            fr.setCollectedBy(admin);
            feeRecordRepository.save(fr);
        }
    }

    // ---------- Sync apartment status ----------
    private void syncApartmentStatuses() {
        for (Apartment a : apartmentRepository.findAll()) {
            long active = residentRepository.countActiveByApartment(a.getId());
            ApartmentStatus next = active > 0 ? ApartmentStatus.OCCUPIED : ApartmentStatus.EMPTY;
            if (a.getStatus() != next) {
                a.setStatus(next);
                apartmentRepository.save(a);
            }
        }
    }
}
