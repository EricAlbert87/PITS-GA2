package ca.pits;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.*;
@Repository public class Store {
 private final JdbcTemplate jdbc; private final ObjectMapper mapper;
 Store(JdbcTemplate j,ObjectMapper m){jdbc=j;mapper=m;}
 <T> List<T> all(String kind,Class<T> type){return jdbc.query("SELECT payload FROM pits_records WHERE kind=? ORDER BY id",(r,i)->{try{return mapper.readValue(r.getString(1),type);}catch(Exception e){throw new IllegalStateException(e);}},kind);}
 boolean exists(String kind,String id){return Boolean.TRUE.equals(jdbc.queryForObject("SELECT COUNT(*)>0 FROM pits_records WHERE kind=? AND id=?",Boolean.class,kind,id));}
 void put(String kind,String id,Object value){try{String s=mapper.writeValueAsString(value);jdbc.update("INSERT INTO pits_records(kind,id,payload) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=?",kind,id,s,s);}catch(com.fasterxml.jackson.core.JsonProcessingException e){throw new IllegalStateException(e);}}
 void remove(String kind,String id){jdbc.update("DELETE FROM pits_records WHERE kind=? AND id=?",kind,id);}
}
