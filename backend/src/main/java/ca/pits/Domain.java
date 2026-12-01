package ca.pits;
import java.math.*;
import java.time.*;
import java.util.*;
public final class Domain {
 public static final String VERSION="DEMO-2026-v1";
 public record Account(String id,String institution,String name,String type){}
 public record Tx(String id,String account,String date,String symbol,String type,BigDecimal quantity,BigDecimal price,BigDecimal fee,String currency,BigDecimal rate,String rateDate,String rateSource,String source,String note){}
 public record Option(String id,String symbol,String type,int contracts,int multiplier,BigDecimal strike,BigDecimal reference,String referenceDate,String expiry,String currency,BigDecimal rate){}
 public record Position(String symbol,String scope,BigDecimal quantity,BigDecimal cost,BigDecimal average,BigDecimal economicAverage,List<String> trace){}
 public record Line(String id,String date,String symbol,String category,BigDecimal amount,String formula,List<String> trace){}
 public record Report(int year,String version,Map<String,BigDecimal> totals,List<Line> lines,List<String> warnings,List<Position> positions){}
 static final BigDecimal ZERO=BigDecimal.ZERO;
 static final MathContext MC=MathContext.DECIMAL128;
 static BigDecimal add(BigDecimal a,BigDecimal b){return a.add(b,MC);} static BigDecimal sub(BigDecimal a,BigDecimal b){return a.subtract(b,MC);} static BigDecimal mul(BigDecimal a,BigDecimal b){return a.multiply(b,MC);} static BigDecimal div(BigDecimal a,BigDecimal b){return b.signum()==0?ZERO:a.divide(b,MC);} static BigDecimal money(BigDecimal a){return a.setScale(2,RoundingMode.HALF_UP);}
 static final class Holding { BigDecimal qty=ZERO,cost=ZERO,prem=ZERO; List<String> trace=new ArrayList<>(); }
 public static void validate(Tx t){
  if(t.id()==null||t.id().isBlank()||t.id().length()>100||t.account()==null||t.account().isBlank()||t.symbol()==null||t.symbol().isBlank()||t.symbol().length()>40)throw new IllegalArgumentException("Identifiant, compte ou titre invalide");
  LocalDate.parse(t.date()); LocalDate.parse(t.rateDate());
  if(!Set.of("ACHAT","VENTE","DIVIDENDE","INTERET","REVENU_ETRANGER","PRIME_EXPIREE","ETAT_INITIAL").contains(t.type()))throw new IllegalArgumentException("Type non pris en charge");
  if(t.quantity()==null||t.quantity().signum()<=0||t.price()==null||t.price().signum()<0||t.fee()==null||t.fee().signum()<0||t.rate()==null||t.rate().signum()<=0)throw new IllegalArgumentException("Quantité, prix, frais ou taux invalide");
  if(!Set.of("CAD","USD","EUR").contains(t.currency())||(t.currency().equals("CAD")&&t.rate().compareTo(BigDecimal.ONE)!=0)||t.rateSource()==null||t.rateSource().isBlank())throw new IllegalArgumentException("Devise ou provenance du taux invalide");
  if(t.type().equals("VENTE")&&t.fee().compareTo(mul(t.quantity(),t.price()))>0)throw new IllegalArgumentException("Frais supérieurs au produit de vente");
 }
 public static Report calculate(int year,List<Account> accounts,List<Tx> txs){
  Map<String,Account> ac=new HashMap<>(); accounts.forEach(a->ac.put(a.id(),a));
  Map<String,Holding> holdings=new TreeMap<>(); Map<String,BigDecimal> totals=new LinkedHashMap<>();
  for(String cat:List.of("Gains en capital","Pertes en capital","Dividendes","Intérêts","Revenus étrangers","Primes expirées"))totals.put(cat,ZERO);
  List<Line> lines=new ArrayList<>(); List<String> warnings=new ArrayList<>();
  List<Tx> sorted=txs.stream().sorted(Comparator.comparing(Tx::date).thenComparing(Tx::id)).toList();
  for(Tx t:sorted){if(LocalDate.parse(t.date()).getYear()>year)continue; Account a=ac.get(t.account()); if(a==null){warnings.add("Compte inconnu : "+t.id());continue;}
   boolean taxable=a.type().equals("NON_ENREGISTRE"), annual=LocalDate.parse(t.date()).getYear()==year;
   String scope=taxable?"NON_ENREGISTRE":a.id(); String key=t.symbol()+"|"+scope; Holding h=holdings.computeIfAbsent(key,k->new Holding());
   BigDecimal gross=mul(mul(t.quantity(),t.price()),t.rate()), fee=mul(t.fee(),t.rate()), value=ZERO; String category=null,formula="";
   List<String> trace=new ArrayList<>(h.trace);trace.add(t.id());
   switch(t.type()){
    case "ACHAT","ETAT_INITIAL" -> {if(t.type().equals("ETAT_INITIAL")&&h.qty.signum()>0){warnings.add("État initial en conflit : "+t.id());continue;} h.qty=add(h.qty,t.quantity());h.cost=add(h.cost,add(gross,fee));h.trace.add(t.id());if(t.type().equals("ETAT_INITIAL"))warnings.add("Historique partiel : "+t.id());}
    case "VENTE" -> {if(h.qty.compareTo(t.quantity())<0){warnings.add("Quantité insuffisante : "+t.id());continue;} BigDecimal allocated=mul(div(h.cost,h.qty),t.quantity()); BigDecimal proceeds=sub(gross,fee);value=sub(proceeds,allocated);category=value.signum()<0?"Pertes en capital":"Gains en capital";formula=money(proceeds)+" − "+money(allocated); if(value.signum()<0&&sorted.stream().anyMatch(x->x.symbol().equals(t.symbol())&&x.type().equals("ACHAT")&&Math.abs(java.time.temporal.ChronoUnit.DAYS.between(LocalDate.parse(t.date()),LocalDate.parse(x.date())))<=30))warnings.add("Perte apparente potentielle (à valider) : "+t.id()); h.prem=sub(h.prem,mul(div(h.prem,h.qty),t.quantity()));h.cost=sub(h.cost,allocated);h.qty=sub(h.qty,t.quantity());if(h.qty.signum()==0){h.cost=ZERO;h.prem=ZERO;}h.trace.add(t.id());}
    case "DIVIDENDE","INTERET","REVENU_ETRANGER","PRIME_EXPIREE" -> {value=sub(gross,fee);category=switch(t.type()){case "DIVIDENDE"->"Dividendes";case "INTERET"->"Intérêts";case "REVENU_ETRANGER"->"Revenus étrangers";default->"Primes expirées";};formula=t.quantity()+" × "+t.price()+" × "+t.rate()+" − "+money(fee);trace=List.of(t.id());if(t.type().equals("PRIME_EXPIREE")){h.prem=add(h.prem,value);h.trace.add(t.id());}}
   }
   if(annual&&taxable&&category!=null){totals.put(category,add(totals.get(category),value));lines.add(new Line(t.id(),t.date(),t.symbol(),category,money(value),formula,trace));}
  }
  List<Position> positions=new ArrayList<>();holdings.forEach((key,h)->{if(h.qty.signum()>0){String[] k=key.split("\\|",2);positions.add(new Position(k[0],k[1],h.qty,money(h.cost),money(div(h.cost,h.qty)),money(div(sub(h.cost,h.prem),h.qty)),List.copyOf(h.trace)));}});
  totals.replaceAll((k,v)->money(v));return new Report(year,VERSION,totals,lines,warnings,positions);
 }
 public static BigDecimal liquidity(Option o){return o.type().equals("PUT_VENDU")?money(mul(mul(o.strike(),BigDecimal.valueOf((long)o.contracts()*o.multiplier())),o.rate())):ZERO;}
 public static String status(Option o){int cmp=o.reference().compareTo(o.strike());if(cmp==0)return "ATM";return (o.type().startsWith("PUT")?cmp<0:cmp>0)?"ITM":"OTM";}
}
